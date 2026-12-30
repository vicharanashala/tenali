/**
 * TENALI - Educational Quiz Platform Server
 *
 * A comprehensive Node.js/Express server that powers an educational quiz and math problem-solving platform.
 *
 * ARCHITECTURE:
 * - Framework: Express.js (RESTful API server)
 * - Static Hosting: Serves React/Vue client built to ../client/dist
 * - Port: Configurable via PORT env var, defaults to 4000
 * - Server Address: 0.0.0.0 (accessible from any interface)
 *
 * FEATURES:
 * 1. General Knowledge Quizzes: Multiple choice GK questions with difficulty levels and genres
 * 2. Math Learning Modules:
 *    - Basic Arithmetic: Addition, subtraction, multiplication with difficulty scaling
 *    - Multiplication Tables: 1-10 multiplication drills
 *    - Quadratic Evaluation: Evaluate quadratic functions (y = ax² + bx + c) at given x values
 *    - Square Root Approximation: Estimate square roots by bands/difficulty levels
 *    - Polynomial Multiplication: Expand polynomial expressions (easy to hard)
 *    - Polynomial Factorization: Factor quadratic expressions into linear factors
 *    - Prime Factorization: Decompose numbers into prime factors
 *    - Quadratic Formula: Solve quadratic equations using the quadratic formula
 *    - Simultaneous Equations: Solve 2×2 or 3×3 linear systems
 *    - Function Evaluation: Evaluate linear/multilinear functions
 *    - Line Equations: Derive line equation (y = mx + c) from two points
 * 3. Vocabulary Builder: Word definitions with difficulty levels (easy/medium/hard)
 *
 * API ENDPOINTS:
 * - /api/health: Server health check
 * - /gk-api/*: General knowledge quiz endpoints
 * - /vocab-api/*: Vocabulary builder endpoints
 * - /addition-api/*: Basic addition problems
 * - /multiply-api/*: Multiplication table drills
 * - /quadratic-api/*: Quadratic function evaluation
 * - /sqrt-api/*: Square root approximation
 * - /polymul-api/*: Polynomial multiplication
 * - /polyfactor-api/*: Polynomial factorization
 * - /primefactor-api/*: Prime factorization
 * - /qformula-api/*: Quadratic formula solver
 * - /simul-api/*: Simultaneous linear equations
 * - /funceval-api/*: General function evaluation
 * - /lineq-api/*: Line equation derivation
 * - /basicarith-api/*: Basic arithmetic (+, −, ×)
 */

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const math = require('mathjs');
const fs = require('fs');
const path = require('path');
const http = require('http');
const wordCreator = require('./wordCreator');
const logger = require('./lib/logger');
const { randomInt, digitRange, gcd, lcm, simplifyFraction, pick } = require('./lib/mathHelpers');
const { generateExplanation } = require('./explanations');

// Catch what would otherwise be a silent crash (or, for unhandled promise
// rejections on Node 15+, a crash with no application-level record of why).
// Log first, then exit so the process manager (systemd's tenali.service)
// restarts a clean process rather than continuing in a possibly-corrupt state.
process.on('uncaughtException', (err) => {
  logger.error('process', 'uncaughtException:', err);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  logger.error('process', 'unhandledRejection:', reason);
  process.exit(1);
});


// Initialize Express app and configure middleware
const app = express();
const PORT = process.env.PORT || 4000;
const clientDistPath = path.join(__dirname, '..', 'client', 'dist');
const questionsDir = path.join(__dirname, '..', 'chitragupta', 'questions');
const SUBPATH_REDIRECT = (process.env.SUBPATH_REDIRECT || '/matrixmystics').replace(/\/+$/, '');

// Behind nginx: trust the first proxy hop so rate limiting keys off the real
// client IP (X-Forwarded-For) instead of 127.0.0.1.
app.set('trust proxy', 1);

// CORS: allow only trusted frontend origins (the app is same-origin; extra
// origins configurable via CORS_ORIGINS, comma-separated).
const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS ||
  'https://tenali.fun,http://localhost:5173,http://127.0.0.1:5173')
  .split(',').map(o => o.trim()).filter(Boolean);
app.use(cors({
  origin(origin, cb) {
    // Allow non-browser requests (no Origin header) and allowlisted origins.
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
    return cb(null, false);
  }
}));
// JSON parsing: Handle application/json request bodies
app.use(express.json());

// Rate limiting. 'trust proxy' above makes the per-IP key correct behind nginx.
// Strict on login (anti-brute-force); looser on the rest of /api. The quiz
// question/check endpoints use the /<type>-api/* prefix, so they are NOT limited.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,                // max attempts per IP per window
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
});
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,      // 1 minute
  limit: 300,               // generous; app-data endpoints only
  standardHeaders: 'draft-7',
  legacyHeaders: false,
});
app.use('/api/auth/login', authLimiter);
app.use('/api/', apiLimiter);

// ─── Health ──────────────────────────────────────────────────────────────────
// Liveness probe. `render.yaml` declares `healthCheckPath: /api/health`, so
// this route has to exist and has to answer JSON — without it the request
// falls through to the SPA catch-all and returns index.html with a 200,
// which tells the orchestrator nothing about the API it thinks it checked.
//
// Deliberately does not touch MongoDB: a liveness probe that depends on the
// database reports "down" exactly when the database is the thing that broke,
// which is a different question from "is this process serving requests?".
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    node: process.versions.node,
  });
});

// Static file serving: Serve built React/Vue client (both root and sub-path mount)
app.use(express.static(clientDistPath));
if (SUBPATH_REDIRECT && SUBPATH_REDIRECT !== '/') {
  app.use(SUBPATH_REDIRECT, express.static(clientDistPath));
}

// ─── Auth (MongoDB + JWT) ────────────────────────────────────────────────────
// Adds /api/auth/login and /api/auth/me. Hardcoded users are seeded into
// MongoDB on startup. If Mongo is unreachable the rest of the server still
// serves; only the auth endpoints will return 503.
const auth = require('./auth');
const transferScenarios = require('./transferScenarios');
const progress = require('./progress');
const hints = require('./hints');
const translate = require('./translate');

// Load static collections definitions
let collections = [];
try {
  collections = JSON.parse(fs.readFileSync(path.join(__dirname, 'collections.json'), 'utf8'));
  console.log(`[collections] loaded ${collections.length} collections`);
} catch (e) {
  logger.error(null,'[collections] failed to load collections.json:', e.message);
}
app.use('/api/auth', auth.router);
app.use('/api/progress', progress.router);
app.use('/api/hints', hints);
app.use('/api/translate', translate.router);
app.use('/api/review', require('./routes/review'));

// ── Concept Playgrounds ──────────────────────────────────────────────────────
// The 5-stage conceptual loop that fronts the qformula and simul drills.
// Both routers authenticate every request; learner identity is the JWT `sub`.
const conceptSession = require('./conceptSession');
const conceptPlay = require('./conceptPlay');
app.use('/api/concept-session', conceptSession);
app.use('/api/concept-playgrounds', conceptPlay);
const treasurehuntRouter = require('./treasurehunt/routes');

console.log("Treasure router imported");

app.use('/treasurehunt-api/', (req, res, next) => {
    console.log("Treasure API:", req.method, req.url);
    next();
});

app.use('/treasurehunt-api', treasurehuntRouter);
app.get('/test-12345', (req, res) => {
  res.json({
    ok: true,
    message: "THIS IS THE SERVER YOU ARE EDITING"
  });
});
// Always populate the in-memory fallback, even before Mongo is up.
auth.seedUsers().catch((err) => {
  logger.error(null, '[auth] in-memory seeding failed:', err.message);
});

async function connectAuthMongoWithRetry(attempt = 1) {
  const maxAttempts = Number(process.env.MONGO_CONNECT_ATTEMPTS || 10);
  const retryDelayMs = Number(process.env.MONGO_CONNECT_RETRY_MS || 2000);

  try {
    await auth.connectMongo();
  } catch (err) {
    if (attempt >= maxAttempts) {
      logger.error(null,'[auth] Mongo connect failed - using in-memory auth:', err.message);
      return;
    }

    logger.warn(null,
      `[auth] Mongo unavailable (${err.message}); retrying in ${Math.round(retryDelayMs / 1000)}s ` +
      `(${attempt}/${maxAttempts})`
    );
    setTimeout(() => connectAuthMongoWithRetry(attempt + 1), retryDelayMs);
    return;
  }

  // Mongo is up. Seeding is a separate concern: a failure here must be reported
  // as a seeding failure and must not re-enter the connection retry loop or
  // make the log blame an unreachable database (#295).
  try {
    await auth.seedUsers();
  } catch (err) {
    logger.error(null, '[auth] Mongo connected, but seeding users failed:', err.message);
  }
}

connectAuthMongoWithRetry();

/**
 * EXPLANATION SUPPORT MIDDLEWARE
 * â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
 *
 * Intercepts all check endpoint responses when solve=true is in the request body.
 * Adds an 'explanation' field with step-by-step solution guidance.
 * Also marks the response with 'solved: true' to indicate this was a solve request.
 *
 * This middleware enables explanation generation without modifying individual endpoints.
 *
 * USAGE:
 * Send a POST request to any check endpoint with solve=true in the request body:
 *
 * POST /basicarith-api/check
 * { a: 5, b: 3, op: '+', answer: 8, solve: true }
 *
 * Response will include:
 * { correct: true, correctAnswer: 8, message: '...', solved: true,
 *   explanation: 'Step 1: Write the problem: 5 + 3\nStep 2: Calculate: 5 + 3 = 8\n...' }
 */
// Student Attempt Logger Helper
function extractAttemptDetails(req) {
  const path = req.path;
  const body = req.body || {};
  const match = /^\/([a-z0-9]+)-api\/check/i.exec(path);
  if (!match) return null;
  const topicKey = match[1];

  let questionPrompt = '';
  let userInput = '';

  // Extract user answer
  if (body.answer !== undefined) userInput = String(body.answer);
  else if (body.answerOption !== undefined) userInput = String(body.answerOption);
  else if (body.userAnswer !== undefined) userInput = String(body.userAnswer);
  else if (body.val !== undefined) userInput = String(body.val);
  else userInput = JSON.stringify(body);

  // Extract prompt based on topic
  switch (topicKey) {
    case 'gk': {
      const gkQuestions = typeof questions !== 'undefined' ? questions : [];
      const q = gkQuestions.find((item) => Number(item.id) === Number(body.id));
      questionPrompt = q ? q.question : `GK Question ID: ${body.id}`;
      break;
    }
    case 'addition':
      questionPrompt = `Addition: ${body.a} + ${body.b}`;
      break;
    case 'basicarith':
      questionPrompt = `Arithmetic: ${body.a} ${body.op} ${body.b}`;
      break;
    case 'multiply':
      questionPrompt = `Multiplication: ${body.table} x ${body.multiplier}`;
      break;
    case 'quadratic':
      questionPrompt = `Evaluate y = ${body.a}x^2 + ${body.b}x + ${body.c} at x = ${body.x}`;
      break;
    case 'sqrt':
      questionPrompt = `Approximate square root of ${body.q}`;
      break;
    case 'vocab': {
      const vQuestions = typeof vocabQuestions !== 'undefined' ? vocabQuestions : [];
      const q = vQuestions.find((item) => Number(item.id) === Number(body.id));
      questionPrompt = q ? `Vocabulary: what is the meaning of "${q.word}"?` : `Vocabulary Question ID: ${body.id}`;
      break;
    }
    default:
      if (body.prompt) {
        questionPrompt = body.prompt;
      } else if (body.question) {
        questionPrompt = body.question;
      } else {
        const params = { ...body };
        delete params.answer;
        delete params.answerOption;
        delete params.userAnswer;
        delete params.val;
        delete params.solve;
        questionPrompt = `${topicKey.toUpperCase()} Problem: ` + JSON.stringify(params);
      }
  }

  return { topicKey, questionPrompt, userInput };
}

// Global middleware to log student attempts for all quiz/check APIs
app.use((req, res, next) => {
  if (req.method !== 'POST' || !req.path.includes('-api/check')) {
    return next();
  }

  const isSolveOnly = req.body && req.body.solve === true;
  const originalJson = res.json.bind(res);

  res.json = function (data) {
    const jsonResult = originalJson(data);

    if (isSolveOnly) return jsonResult;

    // Run async logging in the background
    (async () => {
      try {
        const user = await getUserFromReq(req);
        if (user) {
          const details = extractAttemptDetails(req);
          if (details) {
            const { topicKey, questionPrompt, userInput } = details;
            
            const isMongo = typeof user._id !== 'undefined';
            if (isMongo) {
              if (auth.StudentAttemptLog) {
                await auth.StudentAttemptLog.create({
                  studentId: user._id,
                  topicKey,
                  questionPrompt,
                  userInput,
                  correct: !!data.correct,
                  hintsClickedCount: req.body.hintsUsed || 0,
                  timeSpentSeconds: req.body.timeSpentSeconds || 0,
                  stageNumber: 3,
                  challengeType: 'standard'
                });
              }
            } else {
              if (!user.attemptLogs) {
                user.attemptLogs = [];
              }
              user.attemptLogs.push({
                topicKey,
                questionPrompt,
                userInput,
                correct: !!data.correct,
                timestamp: new Date(),
                hintsClickedCount: req.body.hintsUsed || 0,
                timeSpentSeconds: req.body.timeSpentSeconds || 0,
                stageNumber: 3,
                challengeType: 'standard'
              });
              await user.save();
            }
          }
        }
      } catch (err) {
        logger.error(null,'[attempt-logger] Failed to log student attempt:', err.message);
      }
    })();

    return jsonResult;
  };

  next();
});

app.use((req, res, next) => {
  // Only intercept POST requests to check endpoints
  if (req.method !== 'POST' || !req.path.includes('-api/check')) {
    return next();
  }

  // Check if solve=true is requested
  const shouldSolve = req.body && req.body.solve === true;
  if (!shouldSolve) {
    return next();
  }

  // Store the original res.json method
  const originalJson = res.json.bind(res);

  // Monkey-patch res.json to intercept the response
  res.json = function (data) {
    // Add solved flag to indicate this was a solve request
    data.solved = true;

    // Generate explanation based on the API type, request data, and response data
    const explanation = generateExplanation(req, data);
    if (explanation) {
      data.explanation = explanation;
    }

    // Call the original res.json with the modified data
    return originalJson(data);
  };

  next();
});

// ─── LIL INTERCEPTOR MIDDLEWARE ──────────────────────────────────────────────
const jwt = require('jsonwebtoken');
const lilProcess = require('./lil/processAttempt');
const { User } = require('./auth');

// Cache the fallback 'tatsavit' user ID so we don't query MongoDB on every anonymous request
let cachedTatsavitUserId = null;
setTimeout(async () => {
  try {
    const u = await User.findOne({ username: 'tatsavit' });
    if (u) cachedTatsavitUserId = u._id.toString();
  } catch {}
}, 3000);

app.use(async (req, res, next) => {
  // Only intercept POST requests to check endpoints
  if (req.method !== 'POST' || !req.path.includes('-api/check')) {
    return next();
  }

  // Skip if it is a solve request (since we only log standard attempts)
  if (req.body && req.body.solve === true) {
    return next();
  }

  // Resolve User ID from Bearer token
  let userId = null;
  const authHeader = req.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (m) {
    try {
      const JWT_SECRET = auth.JWT_SECRET; // single source of truth (server/auth.js)
      const payload = jwt.verify(m[1], JWT_SECRET);
      userId = payload.sub;
    } catch (e) {
      logger.warn(null,'[LIL] JWT verify failed:', e.message);
    }
  }

  // Fallback: Use cached tatsavit user ID (no DB query per request)
  if (!userId) {
    userId = cachedTatsavitUserId;
  }

  // Extract topicId (e.g. "/addition-api/check" -> "addition")
  const pathParts = req.path.split('/');
  const apiName = pathParts[1] || '';
  const topicId = apiName.replace('-api', '');

  // Intercept response JSON
  const originalJson = res.json.bind(res);
  res.json = function (data) {
    // Restore res.json to avoid recursion
    res.json = originalJson;

    // Async LIL execution wrapper
    if (userId && topicId) {
      const payloadInput = {
        userId,
        topicId,
        difficulty: req.query.difficulty || req.body.difficulty || 'easy',
        userAnswer: req.body.userAnswer ?? req.body.answer ?? '',
        isCorrect: !!data.correct,
        sessionGoal: req.body.sessionGoal || 'standard',
        telemetry: req.body.telemetry || {},
        prompt: req.body.prompt || '',
        correctAnswer: req.body.correctAnswer ?? req.body.answer ?? data.correctAnswer ?? data.display ?? '',
        display: req.body.display ?? data.display ?? '',
        options: req.body.options || null,
        questionData: req.body
      };

      // Send response immediately — don't block on DB writes
      originalJson(data);

      // Fire-and-forget: try to save attempt in background
      lilProcess.processAttempt(payloadInput)
        .then(() => {})
        .catch(err => logger.error(null,'[LIL] processAttempt failed:', err.message));
    } else {
      originalJson(data);
    }
  };

  next();
});

// ─── LIL GET QUESTION REVISION INTERCEPTOR ───────────────────────────────────
app.use(async (req, res, next) => {
  // Only intercept GET requests to question endpoints when goal is revision
  if (req.method !== 'GET' || !req.path.includes('-api/question') || req.query.goal !== 'revision') {
    return next();
  }

  // Resolve User ID from Bearer token
  let userId = null;
  const authHeader = req.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (m) {
    try {
      const JWT_SECRET = auth.JWT_SECRET; // single source of truth (server/auth.js)
      const payload = jwt.verify(m[1], JWT_SECRET);
      userId = payload.sub;
    } catch (e) {
      logger.warn(null,'[LIL GET] JWT verify failed:', e.message);
    }
  }

  // Fallback: Use cached tatsavit user ID (no DB query per request)
  if (!userId) {
    userId = cachedTatsavitUserId;
  }

  // Extract topicId (e.g. "/addition-api/question" -> "addition")
  const pathParts = req.path.split('/');
  const apiName = pathParts[1] || '';
  const topicId = apiName.replace('-api', '');

  if (userId && topicId) {
    try {
      const mongoose = require('mongoose');
      const { Attempt } = require('./lil/models');
      
      const unresolved = await Attempt.aggregate([
        { $match: { 
            userId: new mongoose.Types.ObjectId(userId), 
            topicId, 
            prompt: { $exists: true, $ne: null } 
          } 
        },
        { $sort: { createdAt: -1 } },
        { $group: {
            _id: "$prompt",
            latestAttempt: { $first: "$$ROOT" }
        } },
        { $match: { "latestAttempt.isCorrect": false } },
        { $sort: { "latestAttempt.createdAt": -1 } }
      ]);

      const lastFailed = unresolved.length > 0 ? unresolved[0].latestAttempt : null;

      if (lastFailed && lastFailed.prompt) {
        console.log(`[LIL GET] Serving revision question from unresolved failed attempt: ${lastFailed._id}`);
        if (lastFailed.questionData) {
          // Exclude _id if there is any to prevent conflict, but copy everything else
          const qData = { ...lastFailed.questionData };
          delete qData._id;
          return res.json({
            ...qData,
            isRevision: true
          });
        }
        return res.json({
          id: `rev-${lastFailed._id}-${Date.now()}`,
          difficulty: lastFailed.difficulty || 'easy',
          prompt: lastFailed.prompt,
          answer: lastFailed.correctAnswer,
          display: lastFailed.display || String(lastFailed.correctAnswer),
          options: lastFailed.options || undefined,
          isRevision: true
        });
      }
    } catch (err) {
      logger.error(null,'[LIL GET] Failed to fetch revision question:', err);
    }
  }

  // If no failed attempts are found, proceed to normal question generation!
  next();
});

// ── Extracted topic routers (Phase 2) ────────────────────────────────────────
const arithmeticRouter = require('./routes/arithmetic');
app.use('/addition-api',  arithmeticRouter);
app.use('/multiply-api',  arithmeticRouter);
app.use('/basicarith-api', arithmeticRouter);
app.use('/squaring-api',  arithmeticRouter);
app.use('/rounding-api',  arithmeticRouter);
app.use('/decimals-api',  arithmeticRouter);
app.use('/column-addition-api',       arithmeticRouter);
app.use('/column-subtraction-api',    arithmeticRouter);
app.use('/column-multiplication-api', arithmeticRouter);
app.use('/column-division-api',       arithmeticRouter);
app.use('/sqrt-api',                  arithmeticRouter);

const algebraRouter = require('./routes/algebra');
app.use('/quadratic-api', algebraRouter);
app.use('/polymul-api',     algebraRouter);
app.use('/polyfactor-api',  algebraRouter);
app.use('/primefactor-api', algebraRouter);
app.use('/qformula-api',    algebraRouter);
app.use('/simul-api',       algebraRouter);
app.use('/funceval-api',    algebraRouter);
app.use('/lineq-api',       algebraRouter);
app.use('/surds-api',       algebraRouter);
app.use('/indices-api',     algebraRouter);
app.use('/sequences-api',   algebraRouter);
app.use('/ineq-api',        algebraRouter);
app.use('/lineareq-api',    algebraRouter);

const calculusRouter = require('./routes/calculus');
app.use('/log-api',        calculusRouter);
app.use('/diff-api',       calculusRouter);
app.use('/integ-api',      calculusRouter);
app.use('/limits-api',     calculusRouter);
app.use('/diffeq-api',     calculusRouter);

const financialRouter = require('./routes/financial');
app.use('/percent-api',    financialRouter);
app.use('/profitloss-api', financialRouter);
app.use('/shares-api',     financialRouter);
app.use('/banking-api',    financialRouter);
app.use('/gst-api',        financialRouter);
app.use('/ratio-api', financialRouter);

const miscRouter = require('./routes/misc');
app.use('/sets-api',       miscRouter);
app.use('/bounds-api',     miscRouter);
app.use('/sdt-api',        miscRouter);
app.use('/variation-api',  miscRouter);
app.use('/hcflcm-api',     miscRouter);
app.use('/remfactor-api',  miscRouter);
app.use('/fractionadd-api', miscRouter);
app.use('/tatsavit-api',    miscRouter);
app.use('/gymdecimals-api', miscRouter);
app.use('/funcgym-api',     miscRouter);
app.use('/fracaddgym-api',  miscRouter);
app.use('/lineqgym-api',    miscRouter);
app.use('/indicesgym-api',  miscRouter);
app.use('/polygym-api',     miscRouter);
app.use('/gk-api',          miscRouter);
app.use('/vocab-api',       miscRouter);
app.use('/curiosity-api',   miscRouter);

const geometryRouter = require('./routes/geometry');
app.use('/mensur-api',     geometryRouter);
app.use('/bearings-api',   geometryRouter);
app.use('/angles-api',     geometryRouter);
app.use('/triangles-api',  geometryRouter);
app.use('/congruence-api', geometryRouter);
app.use('/polygons-api',   geometryRouter);
app.use('/similarity-api', geometryRouter);
app.use('/invtrig-api',    geometryRouter);
app.use('/trig-api',      geometryRouter);
app.use('/pythag-api',    geometryRouter);
app.use('/heron-api',     geometryRouter);
app.use('/coordgeom-api', geometryRouter);
app.use('/circleth-api',  geometryRouter);

const advancedRouter = require('./routes/advanced');
app.use('/matrix-api',     advancedRouter);
app.use('/bases-api',      advancedRouter);
app.use('/stdform-api',    advancedRouter);
app.use('/binomial-api',   advancedRouter);
app.use('/complex-api',    advancedRouter);
app.use('/dotprod-api',    advancedRouter);
app.use('/section-api',    advancedRouter);
app.use('/linprog-api',    advancedRouter);
app.use('/circmeasure-api',advancedRouter);
app.use('/conics-api',     advancedRouter);
app.use('/vectors-api',       advancedRouter);
app.use('/transform-api',     advancedRouter);
app.use('/linearalgebra-api', advancedRouter);

const statsRouter = require('./routes/stats');
app.use('/permcomb-api',   statsRouter);
const riddleRouter = require('./routes/riddle');
app.use('/riddle-api', riddleRouter);
const matrixMysticsRouter = require('./routes/matrixmystics');
app.use('/matrixmystics-api', matrixMysticsRouter);
const transferRouter = require('./routes/transfer');
app.use('/transfer-api', transferRouter);
app.use('/prob-api',  statsRouter);
app.use('/stats-api', statsRouter);
const visualMathRouter = require('./routes/visual-math');
app.use('/visual-math-api', visualMathRouter);
const sudokuRouter = require('./routes/sudoku');
app.use('/sudoku-api', sudokuRouter);
const laMissionQuizRouter = require('./routes/la-mission-quiz');
app.use('/la-mission-quiz-api', laMissionQuizRouter);
app.use('/dotprodgym-api', advancedRouter);
const { sudokuIsValid, sudokuSolve, sudokuGenerate } = require('./lib/sudoku');

/**
 * Map square root approximation step level to a numeric band
 * Higher steps = larger numbers to approximate square roots for
 * Used for progressive difficulty in sqrt-api
 * @param {number} step - Step number (1 to 100+)
 * @returns {object} {min, max} range of numbers for sqrt estimation
 */
function bandForStep(step) {
  if (step <= 10) return { min: 2, max: 50 };
  if (step <= 20) return { min: 51, max: 150 };
  if (step <= 35) return { min: 151, max: 350 };
  if (step <= 60) return { min: 351, max: 700 };
  return { min: 701, max: 999 };
}

/**
 * Reads all JSON files in `dir` concurrently (fs.promises.readFile lets libuv's
 * thread pool overlap the I/O instead of doing sequential blocking syscalls)
 * and parses each one.
 * @param {string} dir - Directory containing JSON files
 * @returns {Promise<Array<object>>} Array of parsed objects
 */
async function loadJsonDir(dir) {
  const files = fs.readdirSync(dir).filter((file) => file.endsWith('.json'));
  const contents = await Promise.all(
    files.map((file) => fs.promises.readFile(path.join(dir, file), 'utf8'))
  );
  return contents.map((raw) => JSON.parse(raw));
}

// Directory containing conceptual questions
const conceptualDir = path.join(__dirname, '..', 'conceptual', 'questions');

// Load all conceptual questions from JSON files (deduplicated by composite topic_id key)
function loadConceptual() {
  if (!fs.existsSync(conceptualDir)) {
    return [];
  }
  const files = fs.readdirSync(conceptualDir).filter((file) => file.endsWith('.json'));
  const map = new Map();
  files.forEach((file) => {
    const fullPath = path.join(conceptualDir, file);
    try {
      const parsed = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const items = Array.isArray(parsed) ? parsed : [parsed];
      items.forEach((item) => {
        if (item && item.id) {
          const key = `${item.topic || ''}_${item.id}`;
          map.set(key, item);
        }
      });
    } catch (e) {
      console.error(`Failed to parse conceptual question file ${file}:`, e);
    }
  });
  return Array.from(map.values());
}

// Load all conceptual questions at server startup
const conceptualQuestions = loadConceptual();

/**
 * CONCEPTUAL MCQ API
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**
 * GET /conceptual-api/question
 * Fetch a random conceptual multiple-choice question for a given topic
 */
app.get('/conceptual-api/question', (req, res) => {
  const { topic, exclude } = req.query || {};
  if (!topic) {
    return res.status(400).json({ error: 'Missing topic parameter' });
  }

  const allConceptual = loadConceptual();
  let pool = allConceptual.filter((q) => q.topic === topic);
  if (!pool.length) {
    return res.status(404).json({ error: `No conceptual questions for topic: ${topic}` });
  }

  // Validate options (400 Bad Request if empty or missing)
  const invalidQuestion = pool.find(q => !q.options || !q.options.length);
  if (invalidQuestion) {
    return res.status(400).json({ error: 'Options array parameter is missing or empty' });
  }

  const excludeList = exclude ? exclude.split(',') : [];
  const unseen = pool.filter((q) => !excludeList.includes(String(q.id)));
  if (unseen.length > 0) {
    pool = unseen;
  }

  const q = pool[Math.floor(Math.random() * pool.length)];

  res.json({
    id: q.id,
    topic: q.topic,
    question: q.question,
    options: q.options,
    visualType: q.visualType,
    visualData: q.visualData,
    isConceptual: true
  });
});

/**
 * POST /conceptual-api/check
 * Verify the user's selected option for a conceptual MCQ
 */
app.post('/conceptual-api/check', (req, res) => {
  const { id, topic, answerOption } = req.body || {};
  if (!id) {
    return res.status(400).json({ error: 'Missing question ID' });
  }

  const allConceptual = loadConceptual();
  const q = allConceptual.find((item) => String(item.id) === String(id) && (!topic || item.topic === topic));
  if (!q) {
    return res.status(404).json({ error: 'Question not found' });
  }

  const correct = String(answerOption || '').toUpperCase() === String(q.answerOption || '').toUpperCase();
  const display = `${q.answerOption}) ${q.answerText}`;

  res.json({
    correct,
    correctAnswer: q.answerOption,
    correctAnswerText: q.answerText,
    display,
    explanation: q.kidExplanation || q.explanation || '',
    message: correct ? 'Correct! 🎉' : 'Wrong ❌'
  });
});

/**
 * QUADRATIC EVALUATION API
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**
 * Generate a random integer from -9 to 9 (excluding 0)
 * Used internally for quadratic coefficient generation
 * @returns {number} Signed integer in range [-9, 9]
 */
function randomSignedDigit() {
  return randomInt(-9, 9);
}

/**
 * Map quadratic difficulty level to coefficient range
 * Higher difficulty = larger coefficients in the polynomial
 * @param {string} difficulty - 'easy', 'medium', or 'hard'
 * @returns {object} {min, max} coefficient range
 */
function quadraticRange(difficulty) {
  if (difficulty === 'easy') return { min: -3, max: 3 };
  if (difficulty === 'medium') return { min: -6, max: 6 };
  if (difficulty === 'hard') return { min: -9, max: 9 };
  if (difficulty === 'extrahard') return { min: -15, max: 15 };
  return { min: -3, max: 3 };
}

/**
 * Generate a random integer within a given range
 * (Wrapper for consistency in quadratic module)
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function randomInRange(min, max) {
  return randomInt(min, max);
}

/**
 * Format a polynomial term with proper mathematical notation
 * Handles signs, coefficients, and variable exponents
 *
 * Examples:
 *   formatSignedTerm(-5, 'x²', true) → "-5x²"
 *   formatSignedTerm(3, 'x') → "+ 3x"
 *   formatSignedTerm(0, '') → "+ 0" or "0" if first
 *
 * @param {number} value - Coefficient value
 * @param {string} variablePart - Variable part (e.g., 'x', 'x²', '')
 * @param {boolean} isFirst - True if this is the first term (affects sign)
 * @returns {string} Formatted term
 */
function formatSignedTerm(value, variablePart, isFirst = false) {
  if (value === 0) {
    return isFirst ? `0${variablePart}` : `+ 0${variablePart}`;
  }

  const sign = value < 0 ? '-' : '+';
  const absValue = Math.abs(value);
  if (isFirst) {
    return `${value}${variablePart}`;
  }
  return `${sign} ${absValue}${variablePart}`;
}

/**
 * Build a human-readable prompt for quadratic evaluation
 * Formats the equation y = ax² + bx + c with proper mathematical notation
 *
 * @param {number} a - Coefficient of x²
 * @param {number} b - Coefficient of x
 * @param {number} c - Constant term
 * @param {number} x - The x value to evaluate at
 * @returns {string} Prompt text (e.g., "If x = 2, find y for y = 2x² - 3x + 5")
 */
function buildQuadraticPrompt(a, b, c, x, opAB = '+', opBC = '+') {
  // Build each term without leading sign (we control signs via opAB/opBC)
  const first = `${a}${'x²'}`;
  const second = `${Math.abs(b)}${'x'}`;
  const third = `${Math.abs(c)}`;

  const opStr = (op) => (op === '-' ? '-' : '+');

  const expression = `${first} ${opStr(opAB)} ${second} ${opStr(opBC)} ${third}`;
  return `If x = ${x}, find y for y = ${expression}`;
}

/**
 * GET /quadratic-api/question
 * Generate a quadratic function evaluation problem
 * Task: Evaluate y = ax² + bx + c at a given x value
 *
 * Query Parameters:
 *   - difficulty (optional): 'easy', 'medium', or 'hard' (default: 'hard')
 *                            Controls coefficient ranges
 *
 * Response:
 * {
 *   id: string,             // Unique problem ID
 *   a: number,              // x² coefficient
 *   b: number,              // x coefficient
 *   c: number,              // Constant term
 *   x: number,              // Value of x to evaluate at
 *   prompt: string,         // Display text (formatted equation)
 *   answer: number          // Correct y value (a*x² + b*x + c)
 * }
 */
app.get('/quadratic-api/question', (req, res) => {
  const difficulty = req.query.difficulty || 'hard';
  const range = quadraticRange(difficulty);
  // Ensure a ≠ 0 (otherwise it's not truly quadratic)
  let a = 0;
  while (a === 0) a = randomInRange(range.min, range.max);
  const b = randomInRange(range.min, range.max);
  const c = randomInRange(range.min, range.max);
  const x = randomInRange(range.min, range.max);
  const answer = a * x * x + b * x + c;

  res.json({
    id: `quadratic-${Date.now()}-${Math.random()}`,
    a,
    b,
    c,
    x,
    prompt: buildQuadraticPrompt(a, b, c, x),
    answer,
  });
});

/**
 * POST /quadratic-api/check
 * Verify if user correctly evaluated the quadratic function
 *
 * Request Body:
 * {
 *   a: number,              // x² coefficient
 *   b: number,              // x coefficient
 *   c: number,              // Constant term
 *   x: number,              // x value to evaluate at
 *   answer: number          // User's calculated y value
 * }
 *
 * Response:
 * {
 *   correct: boolean,
 *   correctAnswer: number,
 *   message: string
 * }
 */
app.post('/quadratic-api/check', (req, res) => {
  const { a, b, c, x, answer, opAB, opBC } = req.body || {};
  // Compute in sequence applying provided operators (default to +)
  const A = Number(a);
  const B = Number(b);
  const C = Number(c);
  const X = Number(x);
  const left = A * X * X;
  const mid = B * X;
  const third = C;
  const applyOp = (lhs, op, rhs) => op === '-' ? lhs - rhs : lhs + rhs;
  const afterMid = applyOp(left, (opAB || '+').toString(), mid);
  const correctAnswer = applyOp(afterMid, (opBC || '+').toString(), third);
  const correct = Number(answer) === correctAnswer;
  res.json({ correct, correctAnswer, message: correct ? 'Correct' : 'Incorrect' });
});

/**
 * SQUARE ROOT APPROXIMATION API
 * ═══════════════════════════════════════════════════════════════════════════
 */

/**
 * GET /sqrt-api/question
 * Generate a square root approximation problem
 * Task: Estimate the integer square root (floor or ceiling) of a number
 *
 * Difficulty progression: Higher step numbers = larger radicands
 * Steps 1-10: √2 to √50
 * Steps 11-20: √51 to √150
 * Steps 21-35: √151 to √350
 * Steps 36-60: √351 to √700
 * Steps 61+: √701 to √999
 *
 * Query Parameters:
 *   - step (optional): Difficulty level (1-100+; default: 1)
 *
 * Response:
 * {
 *   id: string,             // Unique problem ID
 *   q: number,              // The number under the radical
 *   step: number,           // Difficulty level
 *   prompt: string,         // Display text (e.g., "√42")
 *   floorAnswer: number,    // Floor of the square root
 *   ceilAnswer: number,     // Ceiling of the square root
 *   sqrtRounded: string     // Exact sqrt rounded to 2 decimals (for reference)
 * }
 */
app.get('/sqrt-api/question', (req, res) => {
  // Support both 'step' (legacy) and 'difficulty' parameters
  // If difficulty is provided, map it to a step range
  let step;
  if (req.query.difficulty) {
    const difficulty = req.query.difficulty;
    if (difficulty === 'easy') step = randomInt(1, 5);
    else if (difficulty === 'medium') step = randomInt(6, 10);
    else if (difficulty === 'hard') step = randomInt(11, 20);
    else if (difficulty === 'extrahard') step = randomInt(21, 50);
    else step = randomInt(1, 5); // Default to easy
  } else {
    step = Math.max(1, Number(req.query.step || 1));
  }

  const band = bandForStep(step);
  const q = randomInt(band.min, band.max);
  const sqrt = Math.sqrt(q);
  const floorAnswer = Math.floor(sqrt);
  const ceilAnswer = Math.ceil(sqrt);

  res.json({
    id: `${step}-${Date.now()}-${Math.random()}`,
    q,
    step,
    prompt: `√${q}`,
    floorAnswer,
    ceilAnswer,
    sqrtRounded: sqrt.toFixed(2),
  });
});

/**
 * POST /sqrt-api/check
 * Verify if user's square root approximation is correct
 * Accepts either floor or ceiling as valid (since exact sqrt is non-integer)
 *
 * Request Body:
 * {
 *   q: number,              // The number that was under the radical
 *   answer: number          // User's estimated integer square root
 * }
 *
 * Response:
 * {
 *   correct: boolean,       // True if answer ∈ {floor(√q), ceil(√q)}
 *   floorAnswer: number,
 *   ceilAnswer: number,
 *   sqrtRounded: string,    // Exact value for learning
 *   message: string
 * }
 */
app.post('/sqrt-api/check', (req, res) => {
  const { q, answer } = req.body || {};
  const sqrt = Math.sqrt(Number(q));
  const floorAnswer = Math.floor(sqrt);
  const ceilAnswer = Math.ceil(sqrt);
  const numericAnswer = Number(answer);
  // Accept either floor or ceiling as correct
  const correct = numericAnswer === floorAnswer || numericAnswer === ceilAnswer;

  res.json({
    correct,
    floorAnswer,
    ceilAnswer,
    sqrtRounded: sqrt.toFixed(2),
    message: correct ? 'Correct' : 'Incorrect',
  });
});

/**
 * VOCABULARY BUILDER API
 * â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
 */

// Directory containing vocabulary question JSON files
const vocabDir = path.join(__dirname, '..', 'vocab', 'questions');

/**
 * Load all vocabulary questions from JSON files
 * Each file should contain question objects with id, difficulty, question, options, answerOption, answerText
 * Returns empty array if directory doesn't exist (graceful fallback)
 *
 * @returns {Array<object>} Array of vocabulary question objects
 */
// Vocab is by far the largest set (~7,600 files) — loaded via loadJsonDir()
// (see loadQuestions above) so the reads overlap instead of running one at a
// time.
async function loadVocabAsync() {
  try {
    return await loadJsonDir(vocabDir);
  } catch (e) {
    return [];
  }
}

// Populated by initData() before the server starts listening, same as
// `questions` above.
let vocabQuestions = [];
const banks = require('./lib/question-banks');

// TENALI MIND READER (MVP API)
// ═══════════════════════════════════════════════════════════════════════════
const { QUESTIONS, CONCEPTS } = require('./mindReaderKB');
const { runInference }        = require('./mindReaderEngine');

app.post('/api/mindreader/next', express.json(), (req, res) => {
  const history              = req.body.history              || [];
  const incorrectPredictions = req.body.incorrectPredictions || [];

  const result = runInference(CONCEPTS, QUESTIONS, history, incorrectPredictions);

  console.log(`[MindReader API] History Length: ${history.length} | Remaining: ${result.remainingCount} | Confidence: ${result.confidence} | Prediction: ${result.prediction ? result.prediction.name : 'None'}`);

  if (result.error) {
    // Distinguish "no candidates" (404) from inconsistent state (409)
    const statusCode = result.remainingCount === 0 && incorrectPredictions.length > 0
      ? 404
      : 409;
    return res.status(statusCode).json({ error: result.error });
  }

  return res.json(result);
});

const JWT_SECRET = auth.JWT_SECRET;

// Helper to automatically unlock skins based on MRR threshold
function updateUnlockedSkins(user) {
  if (!user.unlockedSkins) {
    user.unlockedSkins = ["Classic Tenali"];
  }
  let updated = false;
  if (user.mrr >= 1150 && !user.unlockedSkins.includes("Royal Robes")) {
    user.unlockedSkins.push("Royal Robes");
    updated = true;
  }
  if (user.mrr >= 1300 && !user.unlockedSkins.includes("Sage Scholar")) {
    user.unlockedSkins.push("Sage Scholar");
    updated = true;
  }
  return updated;
}

// In-memory profiles fallback when MongoDB is down
const inMemoryProfiles = {}; // Keyed by username -> { username, mrr, mindReaderGamesToday, lastMindReaderGameDate, unlockedSkins }

// Inline helper to authenticate optional users
async function getOptionalUser(req) {
  const authHeader = req.get('authorization') || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) return null;
  try {
    const payload = jwt.verify(match[1], JWT_SECRET);
    const username = payload.username;
    if (!username) return null;

    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      const user = await auth.User.findById(payload.sub);
      if (user) return user;
    }

    // Fall back to in-memory profile
    const lowerName = username.toLowerCase();
    if (!inMemoryProfiles[lowerName]) {
      inMemoryProfiles[lowerName] = {
        username: username,
        xp: 0,
        mrr: 1000,
        mindReaderGamesToday: 0,
        lastMindReaderGameDate: new Date().toDateString(),
        unlockedSkins: ["Classic Tenali"],
        equippedSkin: 'classic',
        equippedTitle: 'Novice Reader',
        worldProgress: [{ worldId: 'number_kingdom', unlocked: true }],
        levelProgress: [],
        isInMemory: true
      };
    }
    return inMemoryProfiles[lowerName];
  } catch (_e) {
    return null;
  }
}

app.get('/api/mindreader/config', (req, res) => {
  res.json({
    dailyLimit: 999999,
    confidenceThreshold: 0.75,
    startingRoyalChances: 3,
    maxQuestions: 20
  });
});

app.get('/api/mindreader/profile', async (req, res) => {
  try {
    const user = await getOptionalUser(req);
    const todayStr = new Date().toDateString();

    if (user) {
      let needsSave = false;
      if (user.lastMindReaderGameDate !== todayStr) {
        user.mindReaderGamesToday = 0;
        user.lastMindReaderGameDate = todayStr;
        needsSave = true;
      }
      if (updateUnlockedSkins(user)) {
        needsSave = true;
      }
      if (needsSave && !user.isInMemory) {
        await user.save();
      }

      return res.json({
        mrr: user.mrr || 1000,
        mindReaderGamesToday: user.mindReaderGamesToday || 0,
        unlockedSkins: user.unlockedSkins || ["Classic Tenali"],
        equippedSkin: user.equippedSkin || 'classic',
        equippedTitle: user.equippedTitle || 'Novice Reader',
        winStreak: user.reverseMindReaderWinStreak || 0,
        authenticated: true,
        username: user.username
      });
    }

    return res.json({
      mrr: 1000,
      mindReaderGamesToday: 0,
      unlockedSkins: ["Classic Tenali"],
      equippedSkin: 'classic',
      equippedTitle: 'Novice Reader',
      authenticated: false
    });
  } catch (err) {
    console.error('[mindreader] profile error:', err);
    return res.status(500).json({ error: 'Internal server error loading profile' });
  }
});

const SKIN_ID_TO_NAME = {
  classic: 'Classic Tenali',
  royal: 'Royal Robes',
  scholar: 'Sage Scholar',
};

app.post('/api/mindreader/equip', express.json(), async (req, res) => {
  const { skin, title } = req.body;
  try {
    const user = await getOptionalUser(req);
    if (user) {
      if (skin) {
        const unlocked = Array.isArray(user.unlockedSkins) && user.unlockedSkins.length > 0
          ? user.unlockedSkins
          : ['Classic Tenali'];
        const skinName = SKIN_ID_TO_NAME[skin];
        if (!skinName && !unlocked.includes(skin)) {
          return res.status(400).json({ error: 'Unknown skin' });
        }
        const resolvedName = skinName || skin;
        if (!unlocked.includes(resolvedName)) {
          return res.status(403).json({ error: 'Skin is not unlocked yet' });
        }
        user.equippedSkin = skin;
      }
      if (title) user.equippedTitle = title;

      if (!user.isInMemory) {
        await user.save();
      } else {
        inMemoryProfiles[user.username.toLowerCase()] = user;
      }
      return res.json({ success: true, equippedSkin: user.equippedSkin, equippedTitle: user.equippedTitle });
    }
    return res.json({ success: true, guest: true });
  } catch (err) {
    console.error('[mindreader] equip error:', err);
    return res.status(500).json({ error: 'Internal server error saving equipment' });
  }
});

app.post('/api/mindreader/end', express.json(), async (req, res) => {
  const { outcome, concept, questionsCount, predictionsMade, scope } = req.body;

  try {
    const user = await getOptionalUser(req);
    let finalMrr = 1000;
    let finalGamesToday = 0;
    let finalSkins = ["Classic Tenali"];
    let authenticated = false;
    let cheated = false;

    if (outcome === 'win' && predictionsMade && predictionsMade.includes(concept)) {
      cheated = true;
    }

    if (user) {
      authenticated = true;
      const todayStr = new Date().toDateString();

      if (user.lastMindReaderGameDate !== todayStr) {
        user.mindReaderGamesToday = 0;
        user.lastMindReaderGameDate = todayStr;
      }

      // Self-reported mode: do not modify MRR rating from client-supplied outcome
      user.mrr = user.mrr || 1000;

      updateUnlockedSkins(user);

      user.mindReaderGamesToday += 1;

      if (!user.isInMemory) {
        await user.save();
      } else {
        inMemoryProfiles[user.username.toLowerCase()] = user;
      }

      finalMrr = user.mrr;
      finalGamesToday = user.mindReaderGamesToday;
      finalSkins = user.unlockedSkins;
    } else {
      // Guest fallback: do not inflate rating from client-supplied outcome
      finalMrr = 1000;
    }

    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      await auth.MindReaderAnalytic.create({
        outcome: cheated ? 'loss' : outcome, // Log cheating as loss/discrepancy
        concept: concept || 'Unknown',
        questionsCount: questionsCount || 0,
        scope: scope || 'curriculum',
        predictionsMade: predictionsMade || []
      }).catch(err => console.error('[mindreader] failed to save analytic:', err));
    }

    const { CONCEPTS } = require('./mindReaderKB');
    const matchedConcept = CONCEPTS.find(c => c.name === concept || c.id === concept);
    const recommendations = matchedConcept ? matchedConcept.recommendations : {
      related: [],
      prerequisites: [],
      exercises: []
    };

    return res.json({
      mrr: finalMrr,
      mindReaderGamesToday: finalGamesToday,
      unlockedSkins: finalSkins,
      equippedSkin: user ? user.equippedSkin : 'classic',
      equippedTitle: user ? user.equippedTitle : 'Novice Reader',
      authenticated,
      recommendations,
      cheated
    });

  } catch (err) {
    console.error('[mindreader] end game error:', err);
    return res.status(500).json({ error: 'Internal server error ending game' });
  }
});

app.get('/mindreader', (_req, res) => {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

// ═══════════════════════════════════════════════════════════════════════════
// TENALI REVERSE MIND READER (API)
// ═══════════════════════════════════════════════════════════════════════════
const { REVERSE_CONCEPTS, REVERSE_QUESTIONS, PERSONALITY_RESPONSES } = require('./mindReaderKB2');
const crypto = require('crypto');

// ─── GUESS WHAT'S ON TENALI'S MIND (CONFIGS) ──────────────────────────────────
let worldsConfig = [];
let levelsConfig = [];
let conceptsConfig = {};

try {
  const dataDir = path.join(__dirname, 'data');
  worldsConfig = JSON.parse(fs.readFileSync(path.join(dataDir, 'worlds.json'), 'utf8'));
  levelsConfig = JSON.parse(fs.readFileSync(path.join(dataDir, 'levels.json'), 'utf8'));
  conceptsConfig = JSON.parse(fs.readFileSync(path.join(dataDir, 'concepts.json'), 'utf8'));
  console.log(`[GuessMind] Loaded ${worldsConfig.length} worlds, ${levelsConfig.length} levels, and ${Object.keys(conceptsConfig).length} concepts successfully.`);
} catch (err) {
  console.error('[GuessMind] Error loading configuration files:', err);
}

// Seeded random number generator
function seededRandom(seed) {
  const x = Math.sin(seed++) * 10000;
  return x - Math.floor(x);
}

// Seeded shuffle of array based on string seed
function seededShuffle(array, seedString) {
  let seed = 0;
  for (let i = 0; i < seedString.length; i++) {
    seed += seedString.charCodeAt(i);
  }
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const r = seededRandom(seed + i);
    const j = Math.floor(r * (i + 1));
    const temp = shuffled[i];
    shuffled[i] = shuffled[j];
    shuffled[j] = temp;
  }
  return shuffled;
}

// Get randomized levelsConfig matching the seed string
function getRandomizedLevelsConfig(seedString) {
  const randomized = [];
  const worlds = [...new Set(levelsConfig.map(l => l.worldId))];
  
  for (const worldId of worlds) {
    const worldLevels = levelsConfig.filter(l => l.worldId === worldId);
    const worldConceptIds = worldLevels.map(l => l.conceptId);
    const shuffledConceptIds = seededShuffle(worldConceptIds, seedString + '_' + worldId);
    
    worldLevels.forEach((l, idx) => {
      randomized.push({
        ...l,
        conceptId: shuffledConceptIds[idx]
      });
    });
  }
  
  return randomized;
}

// In-memory guess mind sessions
const guessMindSessions = new Map();
// Track last played concept index per level so replaying always advances to a different predefined question set
const levelLastConceptIndexMap = new Map();
const GUESS_MIND_MAX_ATTEMPTS = 3;

class GuessMindSession {
  constructor(gameId, levelNum, selectedConcept, worldId = 'number_kingdom') {
    this.gameId = gameId;
    this.levelNum = levelNum;
    this.worldId = worldId;
    this.selectedConcept = selectedConcept; // full concept object
    this.clueIndex = 0; // starts at Clue 1 (index 0)
    this.hintsRemaining = 3;
    this.hintsUsed = 0;
    this.incorrectGuesses = 0;
    this.maxAttempts = GUESS_MIND_MAX_ATTEMPTS;
    this.guessed = false;
    this.isSubmitting = false;
    this.createdAt = new Date();
  }
}

// Session pruning interval for Guess Mind sessions (runs every 10 mins, cleans sessions older than 30 mins)
setInterval(() => {
  const now = Date.now();
  for (const [gameId, session] of guessMindSessions.entries()) {
    if (now - session.createdAt.getTime() > 30 * 60 * 1000) {
      guessMindSessions.delete(gameId);
      console.log(`[GuessMind] Evicted expired session: ${gameId}`);
    }
  }
}, 10 * 60 * 1000).unref();


// In-memory reverse mind reader sessions
const reverseSessions = new Map();

// Game session helper class
class GameSession {
  constructor(gameId, selectedConcept, difficulty = 'easy') {
    this.gameId = gameId;
    this.selectedConcept = selectedConcept;
    this.difficulty = difficulty;
    this.questionsRemaining = 10;
    this.hintsRemaining = 2;
    this.maxQuestions = 10;
    this.maxHints = 2;
    this.askedQuestions = [];
    this.guessed = false;
    this.createdAt = new Date();
  }
}

// Session pruning interval (runs every 10 mins, cleans sessions older than 30 mins)
setInterval(() => {
  const now = Date.now();
  for (const [gameId, session] of reverseSessions.entries()) {
    if (now - session.createdAt.getTime() > 30 * 60 * 1000) {
      reverseSessions.delete(gameId);
      console.log(`[ReverseMindReader] Evicted expired session: ${gameId}`);
    }
  }
}, 10 * 60 * 1000).unref();

app.post('/api/game/start', express.json(), async (req, res) => {
  try {
    const { difficulty, allowedCategories } = req.body;
    const diff = (difficulty || 'easy').toLowerCase();
    
    // Filter concepts by chosen difficulty level
    let pool = REVERSE_CONCEPTS.filter(c => c.difficulty === diff);
    
    // Additionally filter by allowed categories if provided
    if (allowedCategories && Array.isArray(allowedCategories) && allowedCategories.length > 0) {
      const filtered = pool.filter(c => allowedCategories.includes(c.category));
      if (filtered.length > 0) {
        pool = filtered;
      }
    }
    
    const selectedPool = pool.length > 0 ? pool : REVERSE_CONCEPTS;
    
    const randomIndex = Math.floor(Math.random() * selectedPool.length);
    const concept = selectedPool[randomIndex];
    const gameId = 'sess_' + crypto.randomUUID().replace(/-/g, '');
    
    // Configure question and hint resource limits by difficulty
    let questionsAllowed = 10;
    let hintsAllowed = 2;
    if (diff === 'easy') {
      questionsAllowed = 15;
      hintsAllowed = 3;
    } else if (diff === 'medium') {
      questionsAllowed = 10;
      hintsAllowed = 2;
    } else if (diff === 'hard') {
      questionsAllowed = 6;
      hintsAllowed = 1;
    }
    
    const session = new GameSession(gameId, concept, diff);
    session.questionsRemaining = questionsAllowed;
    session.hintsRemaining = hintsAllowed;
    session.maxQuestions = questionsAllowed;
    session.maxHints = hintsAllowed;
    
    reverseSessions.set(gameId, session);
    
    console.log(`[ReverseMindReader] Started session ${gameId} with concept "${concept.name}" [Level: ${diff}] [Allowed Cats: ${allowedCategories ? allowedCategories.join(',') : 'all'}]`);
    res.json({
      gameId,
      questionsRemaining: session.questionsRemaining,
      hintsRemaining: session.hintsRemaining,
      state: 'PLAYING',
      difficulty: diff
    });
  } catch (err) {
    console.error('[ReverseMindReader] Start game error:', err);
    res.status(500).json({ error: 'Internal server error starting game' });
  }
});

app.post('/api/game/question', express.json(), (req, res) => {
  const { gameId, questionId } = req.body;
  if (!gameId || !questionId) {
    return res.status(400).json({ error: 'Missing gameId or questionId' });
  }
  
  const session = reverseSessions.get(gameId);
  if (!session) {
    return res.status(404).json({ error: 'Game session not found or expired' });
  }
  
  if (session.questionsRemaining <= 0) {
    return res.status(400).json({ error: 'No questions remaining' });
  }
  
  const question = REVERSE_QUESTIONS.find(q => q.id === questionId);
  if (!question) {
    return res.status(400).json({ error: 'Invalid questionId' });
  }
  
  if (session.askedQuestions.includes(questionId)) {
    return res.status(400).json({ error: 'Question already asked' });
  }
  
  const concept = session.selectedConcept;
  const attributeVal = concept.attributes[question.attribute];
  
  let answer = 'dontknow';
  if (attributeVal !== null && attributeVal !== undefined) {
    if (question.operator === 'gte') {
      answer = attributeVal >= question.expectedValue ? 'yes' : 'no';
    } else if (question.operator === 'lte') {
      answer = attributeVal <= question.expectedValue ? 'yes' : 'no';
    } else {
      answer = attributeVal === question.expectedValue ? 'yes' : 'no';
    }
  }
  
  session.questionsRemaining -= 1;
  session.askedQuestions.push(questionId);
  
  const dialoguePool = PERSONALITY_RESPONSES[answer.toUpperCase()];
  const dialogue = dialoguePool[Math.floor(Math.random() * dialoguePool.length)];
  
  console.log(`[ReverseMindReader] Session ${gameId} asked: "${question.text}" -> Answer: ${answer}`);
  res.json({
    dialogue,
    answer,
    questionsRemaining: session.questionsRemaining
  });
});

app.post('/api/game/hint', express.json(), (req, res) => {
  const { gameId } = req.body;
  if (!gameId) {
    return res.status(400).json({ error: 'Missing gameId' });
  }
  
  const session = reverseSessions.get(gameId);
  if (!session) {
    return res.status(404).json({ error: 'Game session not found or expired' });
  }
  
  if (session.hintsRemaining <= 0) {
    return res.status(400).json({ error: 'No hints remaining' });
  }
  
  let hintText = '';
  if (session.hintsRemaining === 2) {
    hintText = session.selectedConcept.hints.hint1;
  } else {
    hintText = session.selectedConcept.hints.hint2;
  }
  
  session.hintsRemaining -= 1;
  
  const hintDialoguePool = PERSONALITY_RESPONSES.HINT;
  const randomPrefix = hintDialoguePool[Math.floor(Math.random() * hintDialoguePool.length)];
  const dialogue = `${randomPrefix}"${hintText}"`;
  
  console.log(`[ReverseMindReader] Session ${gameId} requested hint. Remaining: ${session.hintsRemaining}`);
  res.json({
    dialogue,
    hint: hintText,
    hintsRemaining: session.hintsRemaining
  });
});

app.post('/api/game/guess', express.json(), async (req, res) => {
  const { gameId, guess, winStreak } = req.body;
  if (!gameId || !guess) {
    return res.status(400).json({ error: 'Missing gameId or guess' });
  }
  
  const session = reverseSessions.get(gameId);
  if (!session) {
    return res.status(404).json({ error: 'Game session not found or expired' });
  }
  
  const concept = session.selectedConcept;
  const normalizedGuess = guess.trim().toLowerCase().replace(/\s+/g, '');
  const normalizedConceptName = concept.name.trim().toLowerCase().replace(/\s+/g, '');
  
  const isCorrect = normalizedGuess === normalizedConceptName;
  let rewardPoints = 0;
  let user = null;
  
  try {
    user = await getOptionalUser(req);
  } catch (err) {
    console.error('[ReverseMindReader] Error fetching optional user for guess:', err);
  }
  
  let currentStreak = 0;
  if (isCorrect) {
    if (user) {
      user.reverseMindReaderWinStreak = (user.reverseMindReaderWinStreak || 0) + 1;
      currentStreak = user.reverseMindReaderWinStreak;
    } else {
      currentStreak = parseInt(winStreak || 0, 10) + 1;
    }
    const multiplier = Math.min(1.5, 1.0 + Math.max(0, currentStreak - 1) * 0.1);
    
    let difficultyBonus = 0;
    if (session.difficulty === 'medium') {
      difficultyBonus = 10;
    } else if (session.difficulty === 'hard') {
      difficultyBonus = 25;
    }
    
    rewardPoints = Math.round((20 + (session.questionsRemaining * 2) + (session.hintsRemaining * 5) + difficultyBonus) * multiplier);
  } else {
    if (user) {
      user.reverseMindReaderWinStreak = 0;
    }
    currentStreak = 0;
    rewardPoints = -5;
  }
  
  let finalMrr = 1000;
  let finalGamesToday = 0;
  let finalSkins = ["Classic Tenali"];
  let authenticated = false;
  
  if (user) {
    authenticated = true;
    const todayStr = new Date().toDateString();
    
    if (user.lastMindReaderGameDate !== todayStr) {
      user.mindReaderGamesToday = 0;
      user.lastMindReaderGameDate = todayStr;
    }
    
    user.mrr = Math.max(1000, (user.mrr || 1000) + rewardPoints);
    updateUnlockedSkins(user);
    user.mindReaderGamesToday += 1;
    
    if (!user.isInMemory) {
      await user.save();
    } else {
      inMemoryProfiles[user.username.toLowerCase()] = user;
    }
    
    finalMrr = user.mrr;
    finalGamesToday = user.mindReaderGamesToday;
    finalSkins = user.unlockedSkins || ["Classic Tenali"];
  } else {
    finalMrr = 1000;
  }
  
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState === 1) {
    await auth.MindReaderAnalytic.create({
      outcome: isCorrect ? 'win' : 'loss',
      concept: concept.name,
      questionsCount: 10 - session.questionsRemaining,
      scope: 'reverse_mindreader',
      predictionsMade: [guess],
      questionsAsked: session.askedQuestions,
      hintsRequested: 2 - session.hintsRemaining,
      completionTime: Math.round((new Date() - session.createdAt) / 1000),
      incorrectGuessesCount: isCorrect ? 0 : 1
    }).catch(err => console.error('[ReverseMindReader] Failed to save analytic:', err));
  }
  
  reverseSessions.delete(gameId);
  
  console.log(`[ReverseMindReader] Session ${gameId} guess: "${guess}" | Secret: "${concept.name}" | Correct: ${isCorrect} | Reward: ${rewardPoints} MRR`);
  console.log('[ReverseMindReader] Telemetry prepared:', {
    outcome: isCorrect ? 'win' : 'loss',
    concept: concept.name,
    questionsCount: 10 - session.questionsRemaining,
    questionsAsked: session.askedQuestions,
    hintsRequested: 2 - session.hintsRemaining,
    completionTime: Math.round((new Date() - session.createdAt) / 1000),
    incorrectGuessesCount: isCorrect ? 0 : 1
  });
  
  res.json({
    correct: isCorrect,
    reward: {
      mrrChange: rewardPoints,
      mrr: finalMrr,
      mindReaderGamesToday: finalGamesToday,
      unlockedSkins: finalSkins,
      equippedSkin: user ? user.equippedSkin : 'classic',
      equippedTitle: user ? user.equippedTitle : 'Novice Reader',
      winStreak: currentStreak,
      authenticated
    },
    concept: {
      name: concept.name,
      definition: concept.definition,
      examples: concept.examples,
      funFact: concept.funFact,
      relatedLesson: concept.relatedLesson,
      commonMistakes: concept.commonMistakes
    }
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GUESS WHAT'S ON TENALI'S MIND (MVP API)
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/mindreader/worlds', async (req, res) => {
  try {
    const user = await getOptionalUser(req);
    const seedString = user ? user.username : 'guest';
    const activeLevelsConfig = getRandomizedLevelsConfig(seedString);

    let xp = 0;
    let unlockedWorlds = ['number_kingdom'];
    let levelProgressList = [];

    if (user) {
      xp = user.xp || 0;
      // Ensure world progress exists
      if (!user.worldProgress || user.worldProgress.length === 0) {
        user.worldProgress = [{ worldId: 'number_kingdom', unlocked: true }];
      }
      // Re-calculate unlocks based on current XP
      for (const w of worldsConfig) {
        if (xp >= w.requiredUnlockXP) {
          const exists = user.worldProgress.find(wp => wp.worldId === w.worldId);
          if (!exists) {
            user.worldProgress.push({ worldId: w.worldId, unlocked: true });
          }
        }
      }
      unlockedWorlds = user.worldProgress.filter(wp => wp.unlocked).map(wp => wp.worldId);
      levelProgressList = user.levelProgress || [];
    }

    // Map worlds and add aggregate star counts & kingdom progress
    const worlds = worldsConfig.map((w, idx) => {
      const isUnlocked = idx === 0 || xp >= (w.requiredUnlockXP || 0) || unlockedWorlds.includes(w.worldId);

      // levels in this world
      const levelsInWorld = activeLevelsConfig.filter(lvl => lvl.worldId === w.worldId);
      const levelNums = levelsInWorld.map(lvl => lvl.levelNum);

      // Scoped progress for this specific world
      const worldProgressEntries = levelProgressList.filter(lp => {
        if (lp.worldId) {
          return lp.worldId === w.worldId;
        }
        return w.worldId === 'number_kingdom' && levelNums.includes(lp.levelNum);
      });

      const stars = worldProgressEntries.reduce((sum, lp) => sum + (lp.starsEarned || 0), 0);
      const completedLevelsCount = worldProgressEntries.filter(lp => (lp.starsEarned || 0) > 0).length;
      const totalLevelsCount = levelsInWorld.length || 12;
      const completionPercentage = Math.min(100, Math.round((completedLevelsCount / totalLevelsCount) * 100));

      const levelsWithConceptNames = levelsInWorld.map(lvl => {
        const concept = conceptsConfig[lvl.conceptId];
        return {
          levelNum: lvl.levelNum,
          levelName: lvl.levelName || `Level ${lvl.levelNum}`,
          conceptId: lvl.conceptId,
          conceptName: concept ? concept.name : lvl.conceptId,
          options: lvl.options || [],
          difficultyTier: lvl.difficultyTier || 'easy'
        };
      });

      const minLevel = levelNums.length > 0 ? Math.min(...levelNums) : 1;
      const maxLevel = levelNums.length > 0 ? Math.max(...levelNums) : 12;

      const worldConcepts = levelsInWorld.map(lvl => {
        const c = conceptsConfig[lvl.conceptId];
        return {
          id: lvl.conceptId,
          name: c ? c.name : (lvl.conceptId.charAt(0).toUpperCase() + lvl.conceptId.slice(1).replace(/_/g, ' '))
        };
      });

      const resWorld = {
        worldId: w.worldId,
        worldName: w.worldName,
        requiredUnlockXP: w.requiredUnlockXP,
        themeColor: w.themeColor,
        levelRange: w.levelRange || [minLevel, maxLevel],
        concepts: worldConcepts,
        unlocked: isUnlocked,
        stars,
        completedLevelsCount,
        totalLevelsCount,
        completionPercentage,
        levels: levelsWithConceptNames
      };

      return resWorld;
    });

    res.json({
      xp,
      worlds,
      levelProgress: levelProgressList.reduce((acc, lp) => {
        const key = lp.worldId ? `${lp.worldId}_${lp.levelNum}` : `${lp.levelNum}`;
        acc[key] = lp.starsEarned;
        return acc;
      }, {})
    });
  } catch (err) {
    console.error('[GuessMind] Error loading worlds:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/mindreader/start', express.json(), async (req, res) => {
  try {
    const { levelNum, worldId: requestedWorldId, previousConceptId } = req.body;
    if (!levelNum) {
      return res.status(400).json({ error: 'Missing levelNum' });
    }

    const user = await getOptionalUser(req);

    // Determine which world this level belongs to
    // levelNum is just a sequential completion counter — we need to know the world
    // The client always sends worldId as context
    const targetWorldId = requestedWorldId || 'number_kingdom';
    const world = worldsConfig.find(w => w.worldId === targetWorldId);
    if (!world) {
      return res.status(400).json({ error: 'Invalid worldId' });
    }

    // Progression verification for authenticated users
    if (user) {
      const xp = user.xp || 0;
      if (xp < world.requiredUnlockXP) {
        return res.status(403).json({ error: `World locked. Requires ${world.requiredUnlockXP} XP.` });
      }

      // Sequential: level N requires level N-1 to be completed in this world
      if (parseInt(levelNum, 10) > 1) {
        const completedPrev = (user.levelProgress || []).find(
          lp => lp.levelNum === parseInt(levelNum, 10) - 1 &&
            lp.starsEarned > 0 &&
            (lp.worldId ? lp.worldId === targetWorldId : targetWorldId === 'number_kingdom')
        );
        if (!completedPrev) {
          return res.status(403).json({ error: 'Previous level not completed.' });
        }
      }
    }

    // Find level config for target world and levelNum
    const levelObj = levelsConfig.find(l => l.levelNum === parseInt(levelNum, 10) && l.worldId === targetWorldId);
    
    let selectedConceptId;
    let levelOptions = [];
    let levelName = levelObj ? (levelObj.levelName || `Level ${levelNum}`) : `Level ${levelNum}`;

    if (levelObj && levelObj.conceptPool && levelObj.conceptPool.length > 0) {
      const userIdentifier = user ? user.username : (req.ip || 'guest');
      const trackerKey = `${userIdentifier}_${targetWorldId}_${parseInt(levelNum, 10)}`;
      const lastIdx = levelLastConceptIndexMap.get(trackerKey);

      let prevConcept = previousConceptId;
      if (!prevConcept && lastIdx !== undefined && lastIdx < levelObj.conceptPool.length) {
        prevConcept = levelObj.conceptPool[lastIdx];
      }

      let selectedIndex = 0;
      if (prevConcept && levelObj.conceptPool.includes(prevConcept)) {
        const prevIdx = levelObj.conceptPool.indexOf(prevConcept);
        selectedIndex = (prevIdx + 1) % levelObj.conceptPool.length;
      } else if (lastIdx !== undefined) {
        selectedIndex = (lastIdx + 1) % levelObj.conceptPool.length;
      } else {
        selectedIndex = 0;
      }

      selectedConceptId = levelObj.conceptPool[selectedIndex];
      levelLastConceptIndexMap.set(trackerKey, selectedIndex);
      levelOptions = levelObj.options || [];
    } else {
      // Fallback for general world levels
      const worldLevels = levelsConfig.filter(l => l.worldId === targetWorldId);
      const allConceptIds = [...new Set(worldLevels.map(l => l.conceptId))];
      const shuffleSeed = (user ? user.username : 'guest') + '_' + targetWorldId;
      const availableConceptIds = seededShuffle(allConceptIds, shuffleSeed);
      const levelIdx = (parseInt(levelNum, 10) - 1) % availableConceptIds.length;
      selectedConceptId = availableConceptIds[levelIdx];
    }

    const concept = conceptsConfig[selectedConceptId];

    if (!concept) {
      return res.status(404).json({ error: 'Concept configuration not found' });
    }

    const gameId = 'sess_gm_' + crypto.randomUUID().replace(/-/g, '');
    const session = new GuessMindSession(gameId, parseInt(levelNum, 10), concept, targetWorldId);
    guessMindSessions.set(gameId, session);

    console.log(`[GuessMind] Session ${gameId} started for level ${levelNum} (${levelName}) with secret concept "${concept.name}"`);

    const cluesList = (concept.thoughts && concept.thoughts.length > 0)
      ? concept.thoughts
      : (concept.clues && concept.clues.length > 0 ? concept.clues : [`I am ${concept.name}.`]);

    const firstClue = cluesList[0] || `I am thinking of ${concept.name}.`;

    res.json({
      gameId,
      levelNum: parseInt(levelNum, 10),
      levelName,
      options: levelOptions,
      worldId: targetWorldId,
      clue: firstClue,
      clueIndex: 0,
      hintsRemaining: session.hintsRemaining,
      attemptsRemaining: session.maxAttempts,
      maxAttempts: session.maxAttempts,
      difficultyTier: levelObj ? (levelObj.difficultyTier || 'easy') : 'easy'
    });
  } catch (err) {
    console.error('[GuessMind] Error in start API:', err);
    res.status(500).json({ error: 'Internal server error starting level' });
  }
});

app.post('/api/mindreader/next-clue', express.json(), (req, res) => {
  const { gameId } = req.body;
  if (!gameId) {
    return res.status(400).json({ error: 'Missing gameId' });
  }

  const session = guessMindSessions.get(gameId);
  if (!session) {
    return res.status(404).json({ error: 'Game session not found or expired' });
  }

  const concept = session.selectedConcept;
  const cluesList = (concept.thoughts && concept.thoughts.length > 0)
    ? concept.thoughts
    : (concept.clues && concept.clues.length > 0 ? concept.clues : [`I am ${concept.name}.`]);

  if (session.clueIndex >= cluesList.length - 1) {
    return res.status(400).json({ error: 'All clues already revealed' });
  }

  session.clueIndex += 1;
  const clue = cluesList[session.clueIndex] || cluesList[cluesList.length - 1];

  res.json({
    clue,
    clueIndex: session.clueIndex,
    cluesExhausted: session.clueIndex >= cluesList.length - 1
  });
});

app.post('/api/mindreader/use-hint', express.json(), (req, res) => {
  const { gameId } = req.body;
  if (!gameId) {
    return res.status(400).json({ error: 'Missing gameId' });
  }

  const session = guessMindSessions.get(gameId);
  if (!session) {
    return res.status(404).json({ error: 'Game session not found or expired' });
  }

  if (session.hintsRemaining <= 0) {
    return res.status(400).json({ error: 'No hints remaining' });
  }

  const concept = session.selectedConcept;
  const hintIndex = 3 - session.hintsRemaining;
  const hint = concept.hint
    || (Array.isArray(concept.hints) && concept.hints.length > 0
        ? concept.hints[hintIndex % concept.hints.length]
        : `Think about what makes ${concept.name} special.`);

  session.hintsRemaining -= 1;
  session.hintsUsed += 1;

  res.json({
    hint,
    hintsRemaining: session.hintsRemaining
  });
});

app.post('/api/mindreader/submit-guess', express.json(), async (req, res) => {
  const { gameId, guess, roundSelections } = req.body || {};
  if (!gameId || typeof guess !== 'string' || !guess.trim()) {
    return res.status(400).json({ error: 'Missing gameId or guess' });
  }

  const session = guessMindSessions.get(gameId);
  if (!session || session.guessed) {
    return res.status(404).json({ error: 'Game session not found or expired' });
  }

  if (session.isSubmitting) {
    return res.status(409).json({ error: 'Guess submission already in progress' });
  }

  session.isSubmitting = true;
  try {
    const concept = session.selectedConcept;

    const flexNormalize = (str) => {
      if (!str) return '';
      return str
        .toLowerCase()
        .replace(/\([^)]*\)/g, '')
        .replace(/[^a-z0-9]/g, '')
        .replace(/s$/, '');
    };

    const normalizedGuess = flexNormalize(guess);
    const normalizedConceptName = flexNormalize(concept.name);

    const isCorrect = normalizedGuess === normalizedConceptName;
    const priorIncorrectGuesses = session.incorrectGuesses || 0;
    if (!isCorrect) {
      session.incorrectGuesses = priorIncorrectGuesses + 1;
    }

    const maxAttempts = session.maxAttempts || GUESS_MIND_MAX_ATTEMPTS;
    const rawAttemptsRemaining = Math.max(0, maxAttempts - session.incorrectGuesses);
    const hasRemainingClues = session.clueIndex < 4;
    const attemptsExhausted = !isCorrect && rawAttemptsRemaining <= 0;
    const gameOver = isCorrect || attemptsExhausted || !hasRemainingClues;
    const cluesRemaining = !gameOver && hasRemainingClues;
    const attemptsRemaining = (gameOver && !isCorrect) ? 0 : rawAttemptsRemaining;

    // Close and delete the session before any await so concurrent/repeated submissions
    // cannot replay an ended game or award duplicate rewards.
    if (gameOver) {
      session.guessed = true;
      guessMindSessions.delete(gameId);
    }

    let starsEarned = 0;
    let mrrChange = -5;
    let xpEarned = 0;
    let xpBreakdown = null;
    let starTip = '';
    let user = null;

    try {
      user = await getOptionalUser(req);
    } catch (err) {
      console.error('[GuessMind] Error loading user profile:', err);
    }

    if (isCorrect) {
      // Option 1 Star Evaluation: candidate selection consistency across all 5 rounds (R1-R5)
      let targetCount = 0;
      if (roundSelections && typeof roundSelections === 'object') {
        for (let rIdx = 0; rIdx < 5; rIdx++) {
          const picks = roundSelections[rIdx] || roundSelections[rIdx.toString()] || [];
          if (Array.isArray(picks) && picks.some(p => flexNormalize(p) === normalizedConceptName)) {
            targetCount++;
          }
        }
      } else {
        targetCount = 5; // fallback
      }

      let baseStars = 1;
      if (targetCount >= 5) {
        baseStars = 3;
      } else if (targetCount >= 3) {
        baseStars = 2;
      }

      // Reduce achievable stars per prior wrong guess (3 -> 2 -> 1) so guessing cannot yield 3 stars.
      starsEarned = Math.max(1, baseStars - priorIncorrectGuesses);

      if (priorIncorrectGuesses > 0) {
        starTip = "To get 3 stars, guess correctly on your first attempt and select the secret concept across all 5 rounds!";
      } else if (starsEarned < 3) {
        starTip = "To get 3 stars, select the secret concept in candidate choices across all 5 rounds!";
      }

      // Calculate MRR (penalized for hints and prior wrong guesses)
      const baseMrrFloor = priorIncorrectGuesses > 0 ? 1 : 5;
      mrrChange = Math.max(baseMrrFloor, 10 + (2 * targetCount) - (3 * session.hintsUsed) - (5 * priorIncorrectGuesses));

      // Calculate dynamic XP based on World/Kingdom Difficulty
      let baseXp = 100;
      const targetWorldId = session.worldId || 'number_kingdom';
      switch (targetWorldId) {
        case 'number_kingdom': baseXp = 100; break;
        case 'arithmetic_kingdom': baseXp = 120; break;
        case 'geometry_kingdom': baseXp = 140; break;
        case 'algebra_kingdom': baseXp = 160; break;
        case 'advanced_mathematics': baseXp = 180; break;
        case 'coordinate_calculus': baseXp = 200; break;
        case 'data_logic': baseXp = 220; break;
        default: baseXp = 100; break;
      }

      const levelProgList = user && Array.isArray(user.levelProgress) ? user.levelProgress : [];
      const isReplay = levelProgList.some(
        lp => (lp.worldId ? lp.worldId === targetWorldId : targetWorldId === 'number_kingdom')
          && lp.levelNum === session.levelNum
          && (lp.starsEarned || 0) > 0
      );
      const rawBaseXp = isReplay ? Math.round(baseXp * 0.3) : baseXp;

      // Penalize XP by 30% per prior wrong attempt (floored at 40% for a valid win)
      const attemptFactor = Math.max(0.4, 1 - 0.3 * priorIncorrectGuesses);
      const resolvedBaseXp = Math.round(rawBaseXp * attemptFactor);

      // No-Hint bonus (scaled by attempt accuracy)
      const noHintBonus = session.hintsUsed === 0 ? Math.round(30 * attemptFactor) : 0;

      // Win Streak logic
      let streakBonus = 0;
      let currentStreak = 0;
      if (user) {
        user.guessMindWinStreak = (user.guessMindWinStreak || 0) + 1;
        currentStreak = user.guessMindWinStreak;
        if (currentStreak >= 5) {
          streakBonus = 50;
        } else if (currentStreak === 4) {
          streakBonus = 40;
        } else if (currentStreak === 3) {
          streakBonus = 30;
        } else if (currentStreak === 2) {
          streakBonus = 20;
        }
      } else {
        currentStreak = 1; // Fallback for guest users
      }

      xpEarned = resolvedBaseXp + noHintBonus + streakBonus;

      xpBreakdown = {
        baseXp: resolvedBaseXp,
        noHintBonus,
        streakBonus,
        streak: currentStreak,
        isReplay,
        incorrectAttempts: priorIncorrectGuesses
      };
    }

    let finalMrr = 1000;
    let finalXp = 0;
    let authenticated = false;

    if (user) {
      authenticated = true;
      if (!isCorrect && gameOver) {
        user.guessMindWinStreak = 0; // Reset streak on level failure
      }
      user.mrr = Math.max(1000, (user.mrr || 1000) + mrrChange);
      user.xp = (user.xp || 0) + xpEarned;

      if (!Array.isArray(user.levelProgress)) user.levelProgress = [];
      if (!Array.isArray(user.worldProgress)) user.worldProgress = [];

      if (isCorrect) {
        // Update levelProgress with worldId scope only when the level is won
        const targetWorldId = session.worldId || 'number_kingdom';
        const prevRecord = user.levelProgress.find(lp => {
          if (lp.worldId) return lp.worldId === targetWorldId && lp.levelNum === session.levelNum;
          return targetWorldId === 'number_kingdom' && lp.levelNum === session.levelNum;
        });
        if (prevRecord) {
          if (starsEarned > prevRecord.starsEarned) {
            prevRecord.starsEarned = starsEarned;
          }
          prevRecord.worldId = targetWorldId;
          prevRecord.completedAt = new Date();
        } else {
          user.levelProgress.push({
            worldId: targetWorldId,
            levelNum: session.levelNum,
            conceptId: concept.conceptId,
            starsEarned
          });
        }

        // Recalculate and update worldProgress unlocks
        for (const w of worldsConfig) {
          if (user.xp >= w.requiredUnlockXP) {
            const exists = user.worldProgress.find(wp => wp.worldId === w.worldId);
            if (!exists) {
              user.worldProgress.push({ worldId: w.worldId, unlocked: true });
            }
          }
        }
      }

      if (!user.isInMemory) {
        await user.save();
      } else {
        inMemoryProfiles[user.username.toLowerCase()] = user;
      }

      finalMrr = user.mrr;
      finalXp = user.xp;
    }

    // Save telemetry event
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState === 1) {
      await auth.MindReaderAnalytic.create({
        outcome: isCorrect ? 'win' : 'loss',
        concept: concept.name,
        questionsCount: session.clueIndex + 1, // Number of clues revealed
        scope: 'guess_mind',
        predictionsMade: [guess],
        questionsAsked: [], // Not applicable here
        hintsRequested: session.hintsUsed,
        completionTime: Math.round((new Date() - session.createdAt) / 1000),
        incorrectGuessesCount: session.incorrectGuesses
      }).catch(err => console.error('[GuessMind] Failed to save analytic:', err));
    }

    console.log(`[GuessMind] Session ${gameId} guess: "${guess}" | Secret: "${concept.name}" | Correct: ${isCorrect} | Stars: ${starsEarned} | XP: ${xpEarned} | AttemptsLeft: ${attemptsRemaining}`);

    const responsePayload = {
      correct: isCorrect,
      actualConcept: isCorrect ? concept.name : null,
      gameOver,
      cluesRemaining,
      attemptsRemaining,
      maxAttempts,
      incorrectAttempts: session.incorrectGuesses,
      starsEarned,
      xpEarned,
      starTip: isCorrect ? starTip : '',
      reward: {
        mrrChange,
        mrr: finalMrr,
        xp: finalXp,
        authenticated,
        xpBreakdown
      }
    };

    // Only reveal educationalInfo once the guess is correct or the game has ended.
    if (isCorrect || gameOver) {
      responsePayload.educationalInfo = concept.educationalInfo;
    }

    res.json(responsePayload);
  } finally {
    session.isSubmitting = false;
  }
});

// LEARNING JOURNEY ENDPOINTS
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const { JOURNEY_CURRICULUM } = require('./lil/learning_journey/journeyData');
const {
  getUserProgress,
  getTopicProgression,
  completeConcept,
  getCheckpointQuiz,
  verifyCheckpointQuiz
} = require('./lil/learning_journey/controllers');

app.get('/api/learning-journey/progress', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const progress = await getUserProgress(userId);
    
    // Map all topics to their progression state for the client
    const topicsProgress = JOURNEY_CURRICULUM.map(topic => 
      getTopicProgression(progress, topic.id)
    );

    // Calculate overall journey progress percent
    const totalConcepts = JOURNEY_CURRICULUM.reduce((sum, t) => sum + t.concepts.length, 0);
    const completedConceptsCount = progress.completedConcepts.length;
    const overallProgressPercent = totalConcepts > 0 
      ? Math.round((completedConceptsCount / totalConcepts) * 100) 
      : 0;

    res.json({
      topics: topicsProgress,
      completedConcepts: progress.completedConcepts,
      completedTopics: progress.completedTopics,
      overallProgressPercent
    });
  } catch (err) {
    logger.error(null,'[learning-journey] GET /progress error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/learning-journey/complete-concept', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId, conceptKey } = req.body || {};
    if (!topicId || !conceptKey) {
      return res.status(400).json({ error: 'Missing topicId or conceptKey' });
    }

    const progress = await completeConcept(userId, topicId, conceptKey);
    res.json({ success: true, completedConcepts: progress.completedConcepts });
  } catch (err) {
    logger.error(null,'[learning-journey] POST /complete-concept error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/learning-journey/checkpoint/quiz', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId } = req.query || {};
    if (!topicId) {
      return res.status(400).json({ error: 'Missing topicId' });
    }

    const quiz = await getCheckpointQuiz(userId, topicId);
    res.json(quiz);
  } catch (err) {
    logger.error(null,'[learning-journey] GET /checkpoint/quiz error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/learning-journey/checkpoint/verify', auth.requireAuth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { topicId, answers } = req.body || {};
    if (!topicId || !answers) {
      return res.status(400).json({ error: 'Missing topicId or answers' });
    }

    const result = await verifyCheckpointQuiz(userId, topicId, answers);
    res.json(result);
  } catch (err) {
    logger.error(null,'[learning-journey] POST /checkpoint/verify error:', err.message);
    res.status(400).json({ error: err.message });
  }
});

// /darts-api — Visual Coordinate Geometry (Dart Board)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const dartsRouter = require('./routes/darts');
app.use('/darts-api', dartsRouter);

// WORD CREATOR PUZZLE ROUTER (wordcreator-api)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const wordCreatorRouter = require('./routes/wordCreator');
app.use('/wordcreator-api', wordCreatorRouter);

// CONTRAST CHALLENGE PUZZLE ROUTER (contrast-api)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const contrastRouter = require('./routes/contrast');
app.use('/contrast-api', contrastRouter);

// PROCTOR API — Session management, anomaly logging, emotion tracking
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const { ProctorSession, ProctorEvent, Emotion } = require('./proctorSchema');

// Start a proctored quiz session — public (no login required)
app.post('/api/proctor/start', async (req, res) => {
  try {
    const { quizType, settings, consentGiven, userId, username } = req.body;
    const session = await ProctorSession.create({
      userId: userId || `anon-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      username: username || 'Anonymous',
      quizType: quizType || 'unknown',
      settings: settings || {},
      consentGiven: consentGiven || false,
    });
    res.json({ sessionId: session._id, status: 'active' });
  } catch (e) {
    logger.error(null,'[proctor] start error:', e.message);
    res.status(500).json({ error: 'failed to start proctor session' });
  }
});

// Log a proctor event (anomaly) — public
app.post('/api/proctor/event', async (req, res) => {
  try {
    const { sessionId, type, severity, evidence, metadata, transcript, userId, username } = req.body;
    if (!sessionId || !type) return res.status(400).json({ error: 'sessionId and type required' });
    const event = await ProctorEvent.create({
      sessionId,
      userId: userId || `anon-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      username: username || 'Anonymous',
      type,
      severity: severity || 1,
      evidence: evidence || undefined,
      metadata: metadata || undefined,
      transcript: transcript || metadata?.transcript || undefined,
    });
    await ProctorSession.findByIdAndUpdate(sessionId, {
      $inc: { totalPenalty: severity || 1 },
      $set: { status: (req.body.sessionStatus === 'ejected') ? 'ejected' : undefined },
    });
    res.json({ eventId: event._id, recorded: true });
  } catch (e) {
    logger.error(null,'[proctor] event error:', e.message);
    res.status(500).json({ error: 'failed to log proctor event' });
  }
});

// End a proctored quiz session — public
app.post('/api/proctor/end', async (req, res) => {
  try {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'sessionId required' });
    const session = await ProctorSession.findByIdAndUpdate(
      sessionId,
      { endedAt: new Date(), status: 'completed' },
      { new: true }
    );
    if (!session) return res.status(404).json({ error: 'session not found' });
    const events = await ProctorEvent.find({ sessionId }).sort({ timestamp: 1 });
    res.json({ session, events });
  } catch (e) {
    logger.error(null,'[proctor] end error:', e.message);
    res.status(500).json({ error: 'failed to end proctor session' });
  }
});

// Get proctor session details — admin only.
// A session carries the student's username and id, and every event carries
// base64 webcam images, audio and speech transcripts. Those must not be
// readable by anyone who can reach the server, so this route requires an
// admin token (VULN-01 in #457).
app.get('/api/proctor/session/:id', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  try {
    const session = await ProctorSession.findById(req.params.id);
    if (!session) return res.status(404).json({ error: 'session not found' });
    const events = await ProctorEvent.find({ sessionId: req.params.id }).sort({ timestamp: 1 });
    res.json({ session, events });
  } catch (e) {
    res.status(500).json({ error: 'failed to fetch session' });
  }
});

// Get all proctor sessions — admin only (see the note on /api/proctor/session/:id)
app.get('/api/proctor/ping', (req, res) => { res.json({ ok: true }) });

app.get('/api/proctor/sessions', auth.requireAuth, auth.requireAdmin, async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 100, 200)
    const sessions = await ProctorSession.find({})
      .sort({ startedAt: -1 })
      .limit(limit);
    res.json({ sessions });
  } catch (e) {
    res.status(500).json({ error: 'failed to fetch sessions' });
  }
});

// ─── Face Verification Endpoints (CompreFace proxy) ─────────────────────────

const COMPREFACE_URL = process.env.COMPREFACE_URL || 'http://localhost:8000';
const COMPREFACE_API_KEY = process.env.COMPREFACE_API_KEY || '';

// Register reference face for a session
app.post('/api/proctor/face/register', auth.requireAuth, async (req, res) => {
  try {
    const { sessionId, image } = req.body;
    if (!sessionId || !image) return res.status(400).json({ error: 'sessionId and image required' });
    if (!COMPREFACE_API_KEY) return res.json({ registered: false, reason: 'CompreFace not configured' });

    // Forward to CompreFace detection endpoint
    const cfRes = await fetch(`${COMPREFACE_URL}/api/v1/detection/detect`, {
      method: 'POST',
      headers: { 'x-api-key': COMPREFACE_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ image }),
    });

    if (cfRes.ok) {
      const data = await cfRes.json();
      res.json({ registered: true, faceCount: data.result?.length || 0 });
    } else {
      res.json({ registered: false, reason: 'CompreFace detection failed' });
    }
  } catch (e) {
    logger.error(null,'[face] register error:', e.message);
    res.json({ registered: false, reason: 'CompreFace unreachable' });
  }
});

// Verify face identity against reference — public
app.post('/api/proctor/face/verify', async (req, res) => {
  try {
    const { sessionId, image } = req.body;
    if (!sessionId || !image) return res.status(400).json({ error: 'sessionId and image required' });
    if (!COMPREFACE_API_KEY) return res.json({ verified: true, similarity: 1, reason: 'CompreFace not configured' });

    // Forward to CompreFace verification endpoint
    const cfRes = await fetch(`${COMPREFACE_URL}/api/v1/verification/verify`, {
      method: 'POST',
      headers: { 'x-api-key': COMPREFACE_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ image }),
    });

    if (cfRes.ok) {
      const data = await cfRes.json();
      const similarity = data.result?.face?.similarity || 0;
      res.json({ verified: similarity >= 0.88, similarity });
    } else {
      res.json({ verified: true, similarity: 1, reason: 'CompreFace verification failed' });
    }
  } catch (e) {
    logger.error(null,'[face] verify error:', e.message);
    res.json({ verified: true, similarity: 1, reason: 'CompreFace unreachable' });
  }
});

// ─── Emotion endpoints ───────────────────────────────────────────────────────

// Submit an emotion for a quiz — signed-in students only.
// The identity is taken from the token, not from the request body: a body
// that names another student would file the record under that student
// (VULN-03 in #457). The client already sends the bearer token and skips
// the call when there is none.
app.post('/api/emotions/submit', auth.requireAuth, async (req, res) => {
  try {
    const { quizType, emotion, feedback } = req.body;
    if (!quizType || !emotion) return res.status(400).json({ error: 'quizType and emotion required' });
    const valid = ['very_sad', 'sad', 'neutral', 'happy', 'very_happy'];
    if (!valid.includes(emotion)) return res.status(400).json({ error: 'invalid emotion' });
    const doc = await Emotion.create({
      userId: req.user.id || req.user.username,
      username: req.user.username,
      quizType,
      emotion,
      feedback: feedback || '',
    });
    res.json({ id: doc._id, recorded: true });
  } catch (e) {
    logger.error(null,'[emotion] submit error:', e.message);
    res.status(500).json({ error: 'failed to submit emotion' });
  }
});

// Get emotion stats for a quiz type
app.get('/api/emotions/stats/:quizType', async (req, res) => {
  try {
    const { quizType } = req.params;
    const stats = await Emotion.aggregate([
      { $match: { quizType } },
      { $group: { _id: '$emotion', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]);
    const total = stats.reduce((s, r) => s + r.count, 0);
    const scores = { very_sad: -2, sad: -1, neutral: 0, happy: 1, very_happy: 2 };
    const avg = total > 0
      ? stats.reduce((s, r) => s + r.count * (scores[r._id] || 0), 0) / total
      : 0;
    res.json({ stats, total, averageScore: Math.round(avg * 100) / 100 });
  } catch (e) {
    res.status(500).json({ error: 'failed to fetch emotion stats' });
  }
});

// Get emotion history — the caller's own records, or any student's for an admin.
// The userId filter is a request parameter, so a non-admin's filter is
// ignored rather than honoured: asking for someone else's id must not
// return someone else's records (VULN-03 in #457).
app.get('/api/emotions/history', auth.requireAuth, async (req, res) => {
  try {
    const { userId, limit = 50 } = req.query;
    const isAdmin = req.user.role === 'admin';
    const query = isAdmin
      ? (userId ? { userId: String(userId) } : {})
      : { userId: req.user.id || req.user.username };
    const emotions = await Emotion.find(query).sort({ timestamp: -1 }).limit(parseInt(limit));
    res.json({ emotions });
  } catch (e) {
    res.status(500).json({ error: 'failed to fetch emotion history' });
  }
});

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// /playground — Code execution via Judge0 CE (public API, no auth)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
app.post('/api/playground/run', async (req, res) => {
  try {
    const { source_code, language_id, stdin, cpu_time_limit, memory_limit } = req.body;
    if (!source_code || !language_id) {
      return res.status(400).json({ error: 'source_code and language_id required' });
    }
    const params = new URLSearchParams({
      base64_encoded: 'false',
      wait: 'true',
    });
    const body = {
      source_code,
      language_id,
      stdin: stdin || '',
      cpu_time_limit: cpu_time_limit || 10,
      memory_limit: Math.max(Number(memory_limit) || 262144, 131072),
    };
    const r = await fetch(`https://ce.judge0.com/submissions?${params}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!r.ok) {
      const text = await r.text();
      logger.error(null,'[playground] Judge0 error:', r.status, text);
      return res.status(502).json({ error: 'Judge0 request failed', detail: text });
    }
    const data = await r.json();
    res.json(data);
  } catch (e) {
    logger.error(null,'[playground] error:', e.message);
    res.status(500).json({ error: 'Failed to execute code' });
  }
});

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// /playground2 — Code execution via local subprocess (9 languages)
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
const compiler = require('./compiler');

app.get('/api/playground2/languages', (req, res) => {
  try {
    const langs = compiler.listLanguages();
    res.json({ enabled: compiler.isSandboxed(), languages: langs });
  } catch (e) {
    logger.error(null,'[playground2] list error:', e.message);
    res.status(500).json({ error: 'Failed to list languages' });
  }
});

// Running submitted code is the most dangerous thing this server does, so the
// route is closed three ways: it needs a signed-in user, it is rate limited per
// IP, and it refuses outright while no isolated sandbox exists (503). The last is
// what actually protects the host; the first two limit who could use it once a
// sandbox is in place.
const playground2Limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many runs. Please wait a minute.' },
});

app.post('/api/playground2/run', auth.requireAuth, playground2Limiter, async (req, res) => {
  try {
    if (!compiler.isSandboxed()) {
      return res.status(503).json({
        status: 'DISABLED',
        error: 'The code playground is switched off until it can run code in an isolated sandbox.',
      });
    }
    const { language, code, stdin, timeout } = req.body || {};
    if (typeof language !== 'string' || typeof code !== 'string' || !language || !code) {
      return res.status(400).json({ error: 'language and code required' });
    }
    const result = await compiler.executeCode(language, code, stdin || '', timeout);
    res.json(result);
  } catch (e) {
    logger.error(null,'[playground2] run error:', e.message);
    res.status(500).json({ error: 'Failed to execute code' });
  }
});

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// /riddle-api — Math Riddles
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
app.use('/riddles/images', express.static(path.join(__dirname, 'riddles', 'images')));

// ICT course submissions: a file added as ICT/<folder>/index.html is served at
// /summership/ict/<folder>/. The pages are written by students, so they are sent
// with a sandbox Content-Security-Policy. The page can run its own scripts but gets
// an opaque origin, so it cannot read this site's storage, cookies or login data
// (this also means a page cannot use localStorage).
const ictStatic = express.static(path.join(__dirname, '..', 'ICT'), { index: 'index.html', dotfiles: 'ignore' });
const ictHeaders = (_req, res, next) => {
  res.setHeader('Content-Security-Policy', 'sandbox allow-scripts allow-forms allow-popups');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  next();
};
app.use('/summership/ict', ictHeaders, ictStatic);
app.use('/ict', ictHeaders, ictStatic);
// An ICT path that matches no file is a plain 404, not the Tenali app.
app.use(['/summership/ict', '/ict'], (_req, res) => res.status(404).send('Not found'));

// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
// /graph — Prerequisite DAG visualisation
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
app.get('/graph', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'graph', 'index.html'));
});

app.get('/path', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'graph', 'path.html'));
});

app.get('/enhanced', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'enhanced', 'index.html'));
});

// serves the shared node/edge data used by PathMap
app.get(['/graph-data.json', '/graph/graph-data.json'], (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'graph', 'graph-data.json'));
});

// ═══════════════════════════════════════════════════════════════════════════
// LEARNING TRANSFER CHALLENGES & PROGRESS SYNC API
// â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

const DB_FILE = path.join(__dirname, 'in_memory_users_db.json');
const inMemoryUserProfiles = {};

function loadInMemoryProfiles() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      for (const [username, profile] of Object.entries(data)) {
        inMemoryUserProfiles[username] = {
          ...profile,
          save: async function() {
            saveInMemoryProfiles();
            return this;
          }
        };
      }
      console.log(`[auth] Loaded ${Object.keys(inMemoryUserProfiles).length} in-memory user profiles from persistent file fallback`);
    }
  } catch (err) {
    logger.error(null,'[auth] Failed to load in-memory profiles:', err.message);
  }
}

function saveInMemoryProfiles() {
  try {
    const cleaned = {};
    for (const [username, profile] of Object.entries(inMemoryUserProfiles)) {
      const clone = { ...profile };
      delete clone.save;
      cleaned[username] = clone;
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(cleaned, null, 2), 'utf8');
  } catch (err) {
    logger.error(null,'[auth] Failed to save in-memory profiles:', err.message);
  }
}

// Initialize on server start
loadInMemoryProfiles();

function getInMemoryUser(username) {
  const lowercaseUsername = username.toLowerCase();
  if (!inMemoryUserProfiles[lowercaseUsername]) {
    inMemoryUserProfiles[lowercaseUsername] = {
      username: lowercaseUsername,
      completedTopics: [],
      goldMastery: [],
      coins: 0,
      achievements: { completedCollections: [] },
      pinnedBadges: ["", "", ""],
      totalSolved: 0,
      streak: 0,
      lastActiveDate: "",
      createdAt: new Date(),
      milestones: [],
      save: async function() {
        saveInMemoryProfiles();
        return this;
      }
    };
    saveInMemoryProfiles();
  }
  return inMemoryUserProfiles[lowercaseUsername];
}

async function getUserFromReq(req) {
  const authHeader = req.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!m) return null;
  try {
    const jwt = require('jsonwebtoken');
    const JWT_SECRET = auth.JWT_SECRET; // single source of truth (server/auth.js)
    const payload = jwt.verify(m[1], JWT_SECRET);
    if (payload && payload.username) {
      const mongoose = require('mongoose');
      if (mongoose.connection.readyState === 1) {
        try {
          const dbUser = await auth.User.findById(payload.sub || payload.username);
          if (dbUser) return dbUser;
        } catch (dbErr) {
          logger.error(null,'[auth] Database query failed, falling back to in-memory profile:', dbErr.message);
        }
      }
      return getInMemoryUser(payload.username);
    }
  } catch (e) {
    logger.error(null,'[auth] getUserFromReq error:', e.message);
  }
  return null;
}

function compareAnswers(userStr, expected) {
  if (expected === undefined || expected === null) return false;
  
  const cleanUser = String(userStr || '').replace(/\s+/g, '').replace(/[%₹$,]/g, '').replace(/−/g, '-');
  
  // If expected is a fraction string like "5/12"
  if (typeof expected === 'string' && expected.includes('/')) {
    const [eNum, eDen] = expected.split('/').map(Number);
    const expectedVal = eNum / eDen;
    
    let userVal;
    if (cleanUser.includes('/')) {
      const [uNum, uDen] = cleanUser.split('/').map(Number);
      userVal = uNum / uDen;
    } else {
      userVal = parseFloat(cleanUser);
    }
    
    return !isNaN(userVal) && Math.abs(userVal - expectedVal) <= 0.01;
  }
  
  // Standard numerical comparison
  const expectedNum = parseFloat(expected);
  const userNum = parseFloat(cleanUser);
  if (isNaN(expectedNum) || isNaN(userNum)) {
    // String fallback
    return String(userStr).trim().toLowerCase() === String(expected).trim().toLowerCase();
  }
  
  return Math.abs(userNum - expectedNum) <= 0.01;
}

// Helper to determine if a topic is completed
function isStage3CompletedServer(topicKey, completedTopics) {
  if (!completedTopics || !Array.isArray(completedTopics)) return false;
  if (completedTopics.includes(topicKey)) return true;
  return completedTopics.includes(`${topicKey}-easy`) &&
         completedTopics.includes(`${topicKey}-medium`) &&
         completedTopics.includes(`${topicKey}-hard`);
}

function getTopicBadgeLevelServer(topicKey, completedTopics) {
  if (!completedTopics || !Array.isArray(completedTopics)) return 'locked';
  const easy = completedTopics.includes(`${topicKey}-easy`);
  const medium = completedTopics.includes(`${topicKey}-medium`);
  const hard = completedTopics.includes(`${topicKey}-hard`);
  const started = completedTopics.includes(`${topicKey}-started`);

  if (easy && medium && hard) return 'gold';
  if (easy && medium) return 'silver';
  if (easy) return 'bronze';
  if (started) return 'blue';
  return 'locked';
}

// Compute daily active active practice streak
function checkDailyStreak(user) {
  const now = new Date();
  const istTime = new Date(now.getTime() + (5.5 * 60 * 60 * 1000));
  const todayStr = istTime.toISOString().split('T')[0];

  if (!user.streak || user.streak < 1) {
    user.streak = 1;
  }

  if (!user.lastActiveDate) {
    user.streak = 1;
  } else if (user.lastActiveDate !== todayStr) {
    const lastDate = new Date(user.lastActiveDate);
    const diffTime = Math.abs(new Date(todayStr) - new Date(user.lastActiveDate));
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      user.streak += 1;
    } else if (diffDays > 1) {
      user.streak = 1;
    }
  }
  user.lastActiveDate = todayStr;
}

// Evaluate collections completion and award rewards
function evaluateCollections(user) {
  const newlyCompleted = [];
  for (const col of collections) {
    const isCompleted = col.topics.every(topicKey => isStage3CompletedServer(topicKey, user.completedTopics));
    if (isCompleted) {
      if (!user.achievements) {
        user.achievements = { completedCollections: [] };
      }
      if (!user.achievements.completedCollections) {
        user.achievements.completedCollections = [];
      }
      const alreadySaved = user.achievements.completedCollections.some(c => c.collectionId === col.collectionId);
      if (!alreadySaved) {
        user.achievements.completedCollections.push({
          collectionId: col.collectionId,
          completedAt: new Date()
        });
        user.coins = (user.coins || 0) + col.coinReward;
        newlyCompleted.push(col.collectionId);
      }
    }
  }
  return newlyCompleted;
}

// Progress sync endpoints
app.get('/api/progress', async (req, res) => {
  try {
    const user = await getUserFromReq(req);
    if (!user) {
      return res.json({ completedTopics: [], goldMastery: [], coins: 0, streak: 0, totalSolved: 0 });
    }
    // Do not check daily streak on GET (which runs automatically on page load).
    // We only update/compute active practice streak on POST progress (active solving).
    res.json({
      completedTopics: user.completedTopics || [],
      goldMastery: user.goldMastery || [],
      coins: user.coins || 0,
      streak: user.streak || 0,
      totalSolved: user.totalSolved || 0
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper to populate and synchronize user milestones retroactively
function ensureUserMilestones(user) {
  if (!user.milestones) {
    user.milestones = [];
  }
  
  const hasJoined = user.milestones.some(m => m.event === 'Joined Tenali');
  if (!hasJoined) {
    user.milestones.push({
      event: 'Joined Tenali',
      date: user.createdAt || new Date(),
      type: 'system'
    });
  }

  if (user.achievements && user.achievements.completedCollections) {
    user.achievements.completedCollections.forEach(c => {
      const col = collections.find(colVal => colVal.collectionId === c.collectionId);
      const eventName = `Mastered ${col ? col.name : c.collectionId}`;
      const hasCol = user.milestones.some(m => m.event === eventName);
      if (!hasCol) {
        user.milestones.push({
          event: eventName,
          date: c.completedAt || new Date(),
          type: 'collection',
          badgeType: col ? col.badgeType : 'trophy'
        });
      }
    });
  }

  if (user.completedTopics) {
    user.completedTopics.forEach(topicKey => {
      let suffix = '';
      let displaySuffix = '';
      if (topicKey.endsWith('-started')) {
        suffix = '-started';
        displaySuffix = 'Started';
      } else if (topicKey.endsWith('-easy')) {
        suffix = '-easy';
        displaySuffix = 'Unlocked Bronze in';
      } else if (topicKey.endsWith('-medium')) {
        suffix = '-medium';
        displaySuffix = 'Unlocked Silver in';
      } else if (topicKey.endsWith('-hard') || topicKey.endsWith('-gold')) {
        suffix = topicKey.endsWith('-hard') ? '-hard' : '-gold';
        displaySuffix = 'Unlocked Gold in';
      }
      
      if (suffix) {
        const baseTopic = topicKey.slice(0, -suffix.length);
        const displayName = baseTopic.charAt(0).toUpperCase() + baseTopic.slice(1);
        const eventName = `${displaySuffix} ${displayName}`;
        const hasTopic = user.milestones.some(m => m.event === eventName);
        if (!hasTopic) {
          user.milestones.push({
            event: eventName,
            date: user.createdAt || new Date(),
            type: 'topic',
            badgeType: 'topic'
          });
        }
      }
    });
  }

  const streakMilestones = [3, 7, 15, 30];
  streakMilestones.forEach(days => {
    if ((user.streak || 0) >= days) {
      const eventName = `Reached a ${days}-Day Streak!`;
      const hasStreak = user.milestones.some(m => m.event === eventName);
      if (!hasStreak) {
        user.milestones.push({
          event: eventName,
          date: user.createdAt || new Date(),
          type: 'streak',
          badgeType: `streak_${days}`
        });
      }
    }
  });
}

app.post('/api/progress', express.json(), async (req, res) => {
  try {
    const user = await getUserFromReq(req);
    if (!user) {
      return res.json({ success: true, guest: true });
    }
    const { completedTopics, goldMastery, coins, totalSolved } = req.body;
    
    const oldCompleted = user.completedTopics || [];
    const oldStreak = user.streak || 0;
    
    if (completedTopics) user.completedTopics = completedTopics;
    if (goldMastery) user.goldMastery = goldMastery;
    if (coins !== undefined) user.coins = coins;
    if (totalSolved !== undefined) user.totalSolved = totalSolved;
    
    checkDailyStreak(user);
    const newlyCompleted = evaluateCollections(user);
    
    // Manage journey milestones
    ensureUserMilestones(user);
    
    const newlyAddedTopics = (user.completedTopics || []).filter(t => !oldCompleted.includes(t));
    newlyAddedTopics.forEach(topicKey => {
      let suffix = '';
      let displaySuffix = '';
      if (topicKey.endsWith('-started')) {
        suffix = '-started';
        displaySuffix = 'Started';
      } else if (topicKey.endsWith('-easy')) {
        suffix = '-easy';
        displaySuffix = 'Unlocked Bronze in';
      } else if (topicKey.endsWith('-medium')) {
        suffix = '-medium';
        displaySuffix = 'Unlocked Silver in';
      } else if (topicKey.endsWith('-hard') || topicKey.endsWith('-gold')) {
        suffix = topicKey.endsWith('-hard') ? '-hard' : '-gold';
        displaySuffix = 'Unlocked Gold in';
      }
      
      if (suffix) {
        const baseTopic = topicKey.slice(0, -suffix.length);
        const displayName = baseTopic.charAt(0).toUpperCase() + baseTopic.slice(1);
        const eventName = `${displaySuffix} ${displayName}`;
        const hasTopic = user.milestones.some(m => m.event === eventName);
        if (!hasTopic) {
          user.milestones.push({
            event: eventName,
            date: new Date(),
            type: 'topic',
            badgeType: 'topic'
          });
        }
      }
    });

    newlyCompleted.forEach(colId => {
      const col = collections.find(colVal => colVal.collectionId === colId);
      const eventName = `Mastered ${col ? col.name : colId}`;
      const hasCol = user.milestones.some(m => m.event === eventName);
      if (!hasCol) {
        user.milestones.push({
          event: eventName,
          date: new Date(),
          type: 'collection',
          badgeType: col ? col.badgeType : 'trophy'
        });
      }
    });

    const streakMilestones = [3, 7, 15, 30];
    streakMilestones.forEach(days => {
      if (oldStreak < days && (user.streak || 0) >= days) {
        const eventName = `Reached a ${days}-Day Streak!`;
        const hasStreak = user.milestones.some(m => m.event === eventName);
        if (!hasStreak) {
          user.milestones.push({
            event: eventName,
            date: new Date(),
            type: 'streak',
            badgeType: `streak_${days}`
          });
        }
      }
    });

    await user.save();
    
    res.json({
      success: true,
      completedTopics: user.completedTopics,
      goldMastery: user.goldMastery,
      coins: user.coins,
      streak: user.streak || 0,
      totalSolved: user.totalSolved || 0,
      newlyCompleted
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET Collections progress
app.get('/api/collections/progress', async (req, res) => {
  try {
    const user = await getUserFromReq(req);
    if (!user) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const completedTopics = user.completedTopics || [];
    const progress = collections.map(col => {
      const topicsProgress = col.topics.map(topicKey => {
        return {
          topicKey,
          completed: isStage3CompletedServer(topicKey, completedTopics)
        };
      });
      
      let totalWeight = 0;
      col.topics.forEach(topicKey => {
        const level = getTopicBadgeLevelServer(topicKey, completedTopics);
        if (level === 'gold') totalWeight += 1.0;
        else if (level === 'silver') totalWeight += 0.6;
        else if (level === 'bronze') totalWeight += 0.3;
        else if (level === 'blue') totalWeight += 0.1;
      });

      const rawCompletedCount = Math.round(totalWeight * 10) / 10;
      const completedCount = Number(rawCompletedCount.toFixed(1));
      const percentage = Math.min(100, Math.round((totalWeight / col.topics.length) * 100));
      
      const completedLog = user.achievements && user.achievements.completedCollections
        ? user.achievements.completedCollections.find(c => c.collectionId === col.collectionId)
        : null;
      
      const nextIncomplete = topicsProgress.find(t => !t.completed);
      
      return {
        collectionId: col.collectionId,
        name: col.name,
        description: col.description,
        totalTopics: col.topics.length,
        completedCount,
        percentage,
        completed: rawCompletedCount === col.topics.length,
        topics: topicsProgress,
        nextTopic: nextIncomplete ? nextIncomplete.topicKey : null,
        coinReward: col.coinReward,
        badgeType: col.badgeType,
        completedAt: completedLog ? completedLog.completedAt : null
      };
    });
    res.json({ collections: progress });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST pin achievement badge
app.post('/api/profile/pin', express.json(), async (req, res) => {
  try {
    const user = await getUserFromReq(req);
    if (!user) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const { badgeId, slotIndex } = req.body;
    if (slotIndex === undefined || slotIndex < 0 || slotIndex > 2) {
      return res.status(400).json({ error: 'Invalid slot index' });
    }
    
    let isUnlocked = false;
    if (badgeId === "") {
      isUnlocked = true;
    } else {
      const isCollection = collections.some(c => c.collectionId === badgeId);
      if (isCollection) {
        isUnlocked = user.achievements && user.achievements.completedCollections
          ? user.achievements.completedCollections.some(c => c.collectionId === badgeId)
          : false;
      } else if (badgeId.startsWith('streak_')) {
        const days = parseInt(badgeId.split('_')[1], 10);
        isUnlocked = (user.streak || 0) >= days;
      } else {
        isUnlocked = getTopicBadgeLevelServer(badgeId, user.completedTopics) !== 'locked';
      }
    }
    
    if (!isUnlocked) {
      return res.status(403).json({ error: 'Badge is locked' });
    }
    
    let pins = user.pinnedBadges || [];
    while (pins.length < 3) pins.push("");
    
    if (badgeId !== "") {
      pins = pins.map((p, i) => (p === badgeId && i !== slotIndex) ? "" : p);
    }
    
    pins[slotIndex] = badgeId;
    user.pinnedBadges = pins;
    await user.save();
    
    res.json({ success: true, pinnedBadges: user.pinnedBadges });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET profile showcase details
app.get('/api/profile/showcase', async (req, res) => {
  try {
    const user = await getUserFromReq(req);
    if (!user) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    
    const completedTopics = user.completedTopics || [];
    const uniqueMastered = new Set();
    completedTopics.forEach(t => {
      const base = t.replace(/-(easy|medium|hard|started|adaptive|extrahard)$/, '');
      if (getTopicBadgeLevelServer(base, completedTopics) !== 'locked') {
        uniqueMastered.add(base);
      }
    });
    
    let pins = user.pinnedBadges || ["", "", ""];
    while (pins.length < 3) pins.push("");
    
    const pinnedDetails = pins.map(badgeId => {
      if (!badgeId) return null;
      
      const col = collections.find(c => c.collectionId === badgeId);
      if (col) {
        return {
          badgeId,
          name: col.name,
          type: 'collection',
          badgeType: col.badgeType,
          description: col.description
        };
      }
      
      if (badgeId.startsWith('streak_')) {
        const days = badgeId.split('_')[1];
        return {
          badgeId,
          name: `${days}-Day Streak`,
          type: 'streak',
          badgeType: badgeId,
          description: `Practiced for ${days} consecutive days!`
        };
      }
      
      return {
        badgeId,
        name: badgeId.charAt(0).toUpperCase() + badgeId.slice(1),
        type: 'topic',
        badgeType: 'topic'
      };
    });
    
    // Ensure all milestones are retroactively populated/synchronized
    ensureUserMilestones(user);
    
    const timeline = (user.milestones || []).map(m => ({
      event: m.event,
      date: m.date,
      type: m.type || 'topic',
      badgeType: m.badgeType || 'topic'
    }));
    
    timeline.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    res.json({
      username: user.username,
      streak: user.streak || 0,
      totalSolved: user.totalSolved || 0,
      masteryCount: uniqueMastered.size,
      pinnedBadges: pinnedDetails,
      unlockedBadgesCount: uniqueMastered.size + (user.achievements && user.achievements.completedCollections ? user.achievements.completedCollections.length : 0),
      timeline
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



/**
 * NEW LAB ROUTES (Basic Arithmetic, Mensuration, Visual Math Redux)
 */
const labRoutes = require('./labRoutes');
app.use('/api', labRoutes);

/**
 * CATCH-ALL ROUTE — moved to bottom of file (after all API routes)
 * to avoid shadowing /<type>-api endpoints added later.
 */

/**
 * CATCH-ALL ROUTE
 * â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
 * Serves the React/Vue SPA index.html for all unmatched routes.
 * MUST be the last route — registered after all API endpoints so it does
 * not shadow /<type>-api routes.
 *
 * Sub-path deployments (VITE_BASE_PATH=/matrixmystics) get redirected from the
 * domain root to the sub-path so a user landing on https://tenali.fun/
 * ends up on the live, current build at https://tenali.fun/matrixmystics/
 * instead of being served a stale SPA shell that can't reach the API.
 */
if (SUBPATH_REDIRECT && SUBPATH_REDIRECT !== '/') {
  app.get('/', (_req, res) => res.redirect(302, SUBPATH_REDIRECT + '/'));
}

app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(clientDistPath, 'index.html'));
});

/**
 * START SERVER + BATTLE HANDLER
 * â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
 * Attach Socket.IO to the same HTTP server as Express.
 * Connection limit: 500 concurrent sockets (safety cap).
 * Battle: live fastest-finger duels (KBC-style).
 */
const { Server: SocketIOServer } = require('socket.io');
const httpServer = http.createServer(app);
const io = new SocketIOServer(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  maxHttpBufferSize: 1e6,
  connectionStateRecovery: { maxDisconnectionDuration: 2 * 60 * 1000 },
});



// ─── Connection cap ──────────────────────────────────────────────────────
let connectionCount = 0;
const MAX_CONNECTIONS = 500;
io.use((socket, next) => {
  if (connectionCount >= MAX_CONNECTIONS) {
    return next(new Error('Server at capacity. Try again later.'));
  }
  next();
});
io.on('connection', (socket) => {
  connectionCount++;
  socket.on('disconnect', () => { connectionCount = Math.max(0, connectionCount - 1); });
});

// ─── Battle logic ────────────────────────────────────────────────────────
const BATTLE_ROUNDS = 5;
const ROUND_DURATION_MS = 15000;
const rooms = new Map();

// ─── Stale room cleanup ──────────────────────────────────────────────────
// Rooms are deleted when a match ends or when every player leaves, but a
// room can still be left behind: when one player leaves, it is marked
// 'ended' and stays in memory while the other player is connected, and a
// room can sit idle forever if nobody ever plays in it. This sweep removes
// rooms that have ended or seen no activity for ROOM_IDLE_TIMEOUT_MS.
const ROOM_SWEEP_INTERVAL_MS = 5 * 60 * 1000;
const ROOM_IDLE_TIMEOUT_MS = 10 * 60 * 1000;

function touchRoom(room) {
  if (room) room.lastActivity = Date.now();
}

function sweepStaleRooms(now = Date.now()) {
  let removed = 0;
  for (const [code, room] of rooms) {
    const idle = now - (room.lastActivity || 0) > ROOM_IDLE_TIMEOUT_MS;
    if (room.state !== 'ended' && !idle) continue;
    clearTimeout(room.roundTimer);
    for (const p of room.players) {
      const s = io.sockets.sockets.get(p.socketId);
      if (!s) continue;
      if (room.state !== 'ended') {
        s.emit('roomExpired', { reason: 'Room closed after 10 minutes of inactivity.' });
      }
      s.leave(code);
      if (s.roomCode === code) s.roomCode = null;
    }
    rooms.delete(code);
    removed++;
  }
  if (removed > 0) {
    logger.info('battle', `Swept ${removed} stale room(s); ${rooms.size} active`);
    broadcastOpenRooms();
  }
  return removed;
}

// unref() so this timer never keeps the process alive on shutdown.
setInterval(sweepStaleRooms, ROOM_SWEEP_INTERVAL_MS).unref();

function broadcastOpenRooms() {
  const openRooms = {};
  for (const topic of BATTLE_TOPICS) openRooms[topic] = [];
  for (const [code, room] of rooms) {
    if (room.state === 'waiting' && openRooms[room.topic]) {
      openRooms[room.topic].push({
        code,
        host: room.players[0]?.name || 'Player',
        numQuestions: room.numQuestions,
        players: room.players.length,
      });
    }
  }
  io.emit('openRooms', openRooms);
}

function generateRoomCode() {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 4; i++) code += letters[randomInt(0, letters.length - 1)];
  return rooms.has(code) ? generateRoomCode() : code;
}

const BATTLE_QUESTION_COUNTS = [3, 5, 10, 15];

function generateBattleQ_arithmetic() {
  const ops = ['+', '−', '×', '÷'];
  const op = pick(ops);
  let a = randomInt(1, 99), b = randomInt(1, 99), answer;
  if (op === '+') answer = a + b;
  else if (op === '−') { answer = a; a = a + b; }
  else if (op === '×') { a = randomInt(1, 12); b = randomInt(1, 12); answer = a * b; }
  else { b = randomInt(1, 12); answer = randomInt(1, 12); a = b * answer; }
  return { prompt: op === '÷' ? `${a} ÷ ${b}` : `(${a}) ${op} (${b})`, answer, type: 'number' };
}
function generateBattleQ_multiply() {
  const t = randomInt(2, 15), m = randomInt(1, 10);
  return { prompt: `${t} × ${m}`, answer: t * m, type: 'number' };
}
function generateBattleQ_gk() {
  if (!questions || !questions.length) return generateBattleQ_arithmetic();
  const q = pick(questions);
  const ci = q.answerOption.charCodeAt(0) - 65;
  const shuffled = [...q.options].sort(() => Math.random() - 0.5);
  return { prompt: q.question, options: shuffled, answer: shuffled.indexOf(q.options[ci]), type: 'mcq' };
}

const BATTLE_MODULES = {
  addition:    { name: 'Addition',        icon: '➕', color: '#4a90d9', cat: 'Arithmetic' },
  multiply:    { name: 'Tables',          icon: '✖ï¸', color: '#9b59b6', cat: 'Arithmetic' },
  basicarith:  { name: 'Arithmetic',      icon: 'ðŸ”¢', color: '#7aa2f7', cat: 'Arithmetic' },
  hcflcm:      { name: 'HCF & LCM',       icon: 'ðŸ”„', color: '#4a90d9', cat: 'Arithmetic' },
  primefactor: { name: 'Prime Factors',   icon: 'ðŸ’Ž', color: '#5cb87a', cat: 'Arithmetic' },
  squaring:    { name: 'Squaring',         icon: 'ðŸ“', color: '#9b59b6', cat: 'Arithmetic' },
  sqrt:        { name: 'Square Root',      icon: '√',  color: '#5cb87a', cat: 'Arithmetic' },
  rounding:    { name: 'Rounding',         icon: 'ðŸŽ¯', color: '#4a90d9', cat: 'Arithmetic' },
  decimals:    { name: 'Decimals',         icon: '·',  color: '#7aa2f7', cat: 'Arithmetic' },
  bases:       { name: 'Number Bases',     icon: 'ðŸ–¥',  color: '#5cb87a', cat: 'Arithmetic' },
  stdform:     { name: 'Standard Form',    icon: 'ðŸ”¬', color: '#9b59b6', cat: 'Arithmetic' },
  sdt:         { name: 'Speed, Dist, Time', icon: 'ðŸŽ',  color: '#4a90d9', cat: 'Arithmetic' },
  fractionadd: { name: 'Fractions',        icon: ' fractions', color: '#5cb87a', cat: 'Fractions & Ratios' },
  ratio:       { name: 'Ratio',            icon: '⚖ï¸', color: '#4a90d9', cat: 'Fractions & Ratios' },
  percent:     { name: 'Percentages',      icon: '%',  color: '#7aa2f7', cat: 'Fractions & Ratios' },
  profitloss:  { name: 'Profit & Loss',    icon: 'ðŸ’°', color: '#9b59b6', cat: 'Fractions & Ratios' },
  banking:     { name: 'Banking',          icon: 'ðŸ¦', color: '#4a90d9', cat: 'Fractions & Ratios' },
  gst:         { name: 'GST',              icon: 'ðŸ§¾', color: '#5cb87a', cat: 'Fractions & Ratios' },
  shares:      { name: 'Shares',           icon: 'ðŸ“ˆ', color: '#9b59b6', cat: 'Fractions & Ratios' },
  variation:   { name: 'Variation',        icon: '↔ï¸', color: '#7aa2f7', cat: 'Algebra' },
  lineareq:    { name: 'Linear Equations', icon: 'x',  color: '#4a90d9', cat: 'Algebra' },
  simul:       { name: 'Sim. Equations',   icon: '{x}',color: '#9b59b6', cat: 'Algebra' },
  quadratic:   { name: 'Quadratic',        icon: 'x²', color: '#7aa2f7', cat: 'Algebra' },
  qformula:    { name: 'Quadratic Formula', icon: '±',  color: '#5cb87a', cat: 'Algebra' },
  funceval:    { name: 'Functions',        icon: 'f(x)', color: '#4a90d9', cat: 'Algebra' },
  sequences:   { name: 'Sequences',        icon: '…',  color: '#9b59b6', cat: 'Algebra' },
  indices:     { name: 'Indices',          icon: 'â¿',  color: '#5cb87a', cat: 'Algebra' },
  surds:       { name: 'Surds',            icon: '√n', color: '#7aa2f7', cat: 'Algebra' },
  log:         { name: 'Logarithms',       icon: 'log', color: '#9b59b6', cat: 'Algebra' },
  binomial:    { name: 'Binomial',         icon: 'C(n,k)', color: '#4a90d9', cat: 'Algebra' },
  complex:     { name: 'Complex Numbers',  icon: 'i',  color: '#5cb87a', cat: 'Algebra' },
  remfactor:   { name: 'Remainder Thm',    icon: 'R(x)', color: '#7aa2f7', cat: 'Algebra' },
  lineq:       { name: 'Line Equation',    icon: 'mx+c', color: '#4a90d9', cat: 'Algebra' },
  ineq:        { name: 'Inequalities',     icon: '<>',  color: '#5cb87a', cat: 'Algebra' },
  diff:        { name: 'Differentiation',  icon: "dy/dx", color: '#9b59b6', cat: 'Calculus' },
  integ:       { name: 'Integration',      icon: '∫',  color: '#4a90d9', cat: 'Calculus' },
  limits:      { name: 'Limits',           icon: 'lim', color: '#5cb87a', cat: 'Calculus' },
  angles:      { name: 'Angles',           icon: '∠',  color: '#4a90d9', cat: 'Geometry' },
  triangles:   { name: 'Triangles',        icon: '△',  color: '#7aa2f7', cat: 'Geometry' },
  pythag:      { name: 'Pythagoras',       icon: '⊥',  color: '#5cb87a', cat: 'Geometry' },
  polygons:    { name: 'Polygons',         icon: '⬡',  color: '#9b59b6', cat: 'Geometry' },
  circleth:    { name: 'Circle Thms',      icon: '⊙',  color: '#4a90d9', cat: 'Geometry' },
  coordgeom:   { name: 'Coord. Geometry',  icon: 'ðŸ“', color: '#7aa2f7', cat: 'Geometry' },
  section:     { name: 'Section Formula',  icon: '÷',  color: '#5cb87a', cat: 'Geometry' },
  bearings:    { name: 'Bearings',         icon: 'ðŸ§­', color: '#9b59b6', cat: 'Geometry' },
  mensur:      { name: 'Mensuration',      icon: 'ðŸ“', color: '#4a90d9', cat: 'Geometry' },
  circmeasure: { name: 'Circular Measure', icon: '弧', color: '#5cb87a', cat: 'Geometry' },
  heron:       { name: "Heron's Formula",  icon: '△',  color: '#7aa2f7', cat: 'Geometry' },
  similarity:  { name: 'Similarity',       icon: 'âˆ',  color: '#9b59b6', cat: 'Geometry' },
  congruence:  { name: 'Congruence',       icon: '≅',  color: '#5cb87a', cat: 'Geometry' },
  transform:   { name: 'Transformations',  icon: '↗',  color: '#4a90d9', cat: 'Geometry' },
  prob:        { name: 'Probability',      icon: 'ðŸŽ²', color: '#4a90d9', cat: 'Stats & Prob' },
  stats:       { name: 'Statistics',       icon: 'ðŸ“Š', color: '#7aa2f7', cat: 'Stats & Prob' },
  permcomb:    { name: 'Perm & Comb',      icon: 'nPr', color: '#9b59b6', cat: 'Stats & Prob' },
  matrix:      { name: 'Matrices',         icon: '▦',  color: '#4a90d9', cat: 'Matrices & Vectors' },
  vectors:     { name: 'Vectors',          icon: '→',  color: '#7aa2f7', cat: 'Matrices & Vectors' },
  dotprod:     { name: 'Dot Products',     icon: '·',  color: '#5cb87a', cat: 'Matrices & Vectors' },
  trig:        { name: 'Trigonometry',     icon: '∡',  color: '#5cb87a', cat: 'Trig & Misc' },
  invtrig:     { name: 'Inverse Trig',     icon: 'sinâ»¹', color: '#9b59b6', cat: 'Trig & Misc' },
  gk:          { name: 'GK',              icon: 'ðŸ§ ', color: '#5cb87a', cat: 'Trig & Misc' },
  vocab:       { name: 'Vocabulary',       icon: 'ðŸ“–', color: '#4a90d9', cat: 'Trig & Misc' },
  sudoku:      { name: 'Sudoku',           icon: 'ðŸ”¢', color: '#1abc9c', cat: 'Trig & Misc' },
  linprog:     { name: 'Linear Prog.',     icon: 'lin', color: '#5cb87a', cat: 'Trig & Misc' },
  conics:      { name: 'Conic Sections',   icon: '◯',  color: '#9b59b6', cat: 'Geometry' },
};

const BATTLE_TOPICS = ['arithmetic', 'multiply', 'gk', 'sudoku', ...Object.keys(BATTLE_MODULES).filter(k => k !== 'sudoku')];

function generateBattleQ_addition() {
  const d = pick([1, 2, 3]);
  const range = d === 1 ? [1, 9] : d === 2 ? [10, 99] : [100, 999];
  const a = randomInt(...range), b = randomInt(...range);
  return { prompt: `${a} + ${b}`, answer: a + b, type: 'number' };
}
function generateBattleQ_basicarith() {
  const ops = ['+', '−', '×'];
  const op = pick(ops);
  let a, b, answer;
  if (op === '×') { a = randomInt(2, 12); b = randomInt(2, 12); answer = a * b; }
  else { a = randomInt(1, 99); b = randomInt(1, 99); answer = op === '+' ? a + b : a - b; }
  return { prompt: `${a} ${op} ${b}`, answer, type: 'number' };
}
function generateBattleQ_hcflcm() {
  const type = pick(['hcf', 'lcm']);
  const a = randomInt(2, 50); let b = randomInt(2, 50);
  while (b === a) { b = randomInt(2, 50); }
  const g = gcd(a, b);
  return { prompt: type === 'hcf' ? `HCF of ${a} and ${b}` : `LCM of ${a} and ${b}`,
    answer: type === 'hcf' ? g : (a * b) / g, type: 'number' };
}
function generateBattleQ_primefactor() {
  const n = randomInt(2, 200);
  let temp = n, factors = [];
  for (let d = 2; d * d <= temp; d++) { while (temp % d === 0) { factors.push(d); temp /= d; } }
  if (temp > 1) factors.push(temp);
  return { prompt: `Prime factorize ${n}`, answer: factors.sort((a, b) => a - b).join('×'), type: 'text' };
}
function generateBattleQ_squaring() {
  const a = randomInt(2, 30);
  return { prompt: `${a}² = ?`, answer: a * a, type: 'number' };
}
function generateBattleQ_sqrt() {
  const perfects = [4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144, 169, 196, 225];
  const n = pick(perfects);
  return { prompt: `√${n} = ?`, answer: Math.sqrt(n), type: 'number' };
}
function generateBattleQ_rounding() {
  const n = Math.round((randomInt(100, 9999) + Math.random()) * 100) / 100;
  const dp = pick([0, 1, 2]);
  const answer = dp === 0 ? Math.round(n) : Number(n.toFixed(dp));
  return { prompt: `Round ${n} to ${dp} d.p.`, answer, type: 'number' };
}
function generateBattleQ_decimals() {
  const op = pick(['+', '−', '×']);
  const a = Math.round((randomInt(1, 50) + Math.random()) * 10) / 10;
  const b = Math.round((randomInt(1, 50) + Math.random()) * 10) / 10;
  let answer;
  if (op === '+') answer = Math.round((a + b) * 100) / 100;
  else if (op === '−') answer = Math.round((a - b) * 100) / 100;
  else answer = Math.round(a * b * 100) / 100;
  return { prompt: `${a} ${op} ${b}`, answer, type: 'number' };
}
function generateBattleQ_bases() {
  const n = randomInt(10, 255);
  const base = pick([2, 8, 16]);
  const answer = n.toString(base).toUpperCase();
  const labels = { 2: 'binary', 8: 'octal', 16: 'hexadecimal' };
  return { prompt: `Convert ${n} to ${labels[base]}`, answer, type: 'text' };
}
function generateBattleQ_stdform() {
  const a = randomInt(1, 99);
  const exp = randomInt(1, 5);
  const n = a * Math.pow(10, exp);
  return { prompt: `Write ${n.toLocaleString()} in standard form (e.g. 3.5e7)`, answer: `${a}e${exp}`, type: 'text' };
}
function generateBattleQ_sdt() {
  const type = pick(['speed', 'distance', 'time']);
  if (type === 'speed') {
    const d = randomInt(10, 200), t = randomInt(2, 20);
    return { prompt: `Travel ${d}km in ${t}h. Speed?`, answer: d / t, type: 'number' };
  } else if (type === 'distance') {
    const s = randomInt(10, 100), t = randomInt(2, 15);
    return { prompt: `Speed ${s}km/h for ${t}h. Distance?`, answer: s * t, type: 'number' };
  } else {
    const d = randomInt(20, 200), s = randomInt(5, 50);
    return { prompt: `Travel ${d}km at ${s}km/h. Time (hours)?`, answer: d / s, type: 'number' };
  }
}
function generateBattleQ_fractionadd() {
  const d1 = randomInt(2, 12), d2 = randomInt(2, 12);
  const n1 = randomInt(1, d1 - 1), n2 = randomInt(1, d2 - 1);
  const op = pick(['+', '−']);
  const rn = op === '+' ? n1 * d2 + n2 * d1 : n1 * d2 - n2 * d1;
  const rd = d1 * d2;
  const g = gcd(Math.abs(rn), rd);
  return { prompt: `${n1}/${d1} ${op} ${n2}/${d2} (as fraction a/b)`, answer: `${rn/g}/${rd/g}`, type: 'text' };
}
function generateBattleQ_ratio() {
  const a = randomInt(1, 10), b = randomInt(1, 10);
  const total = randomInt(20, 200);
  const answer = Math.round(a * total / (a + b));
  return { prompt: `Ratio ${a}:${b}, total = ${total}. Find the larger share.`, answer, type: 'number' };
}
function generateBattleQ_percent() {
  const base = randomInt(10, 500);
  const pct = pick([10, 15, 20, 25, 30, 40, 50]);
  const answer = base * pct / 100;
  return { prompt: `${pct}% of ${base} = ?`, answer, type: 'number' };
}
function generateBattleQ_profitloss() {
  const cp = randomInt(20, 200) * 5;
  const profit = randomInt(5, 40) * 5;
  return { prompt: `CP=$${cp}, SP=$${cp + profit}. Profit?`, answer: profit, type: 'number' };
}
function generateBattleQ_banking() {
  const p = randomInt(5, 50) * 1000, r = pick([5, 6, 7, 8, 10]);
  const t = pick([1, 2, 3]);
  const si = p * r * t / 100;
  return { prompt: `Simple interest on $${p} at ${r}% for ${t} year(s)?`, answer: si, type: 'number' };
}
function generateBattleQ_gst() {
  const price = randomInt(100, 5000);
  const rate = pick([5, 12, 18, 28]);
  const gst = Math.round(price * rate / 100);
  return { prompt: `GST on $${price} at ${rate}%?`, answer: gst, type: 'number' };
}
function generateBattleQ_shares() {
  const mv = randomInt(50, 200), fv = pick([10, 20, 50, 100]);
  const div = pick([5, 8, 10, 12, 15]);
  const shares = randomInt(5, 20);
  const income = shares * fv * div / 100;
  return { prompt: `${shares} shares, FV=$${fv}, dividend ${div}%. Annual income?`, answer: income, type: 'number' };
}
function generateBattleQ_variation() {
  const type = pick(['direct', 'inverse']);
  if (type === 'direct') {
    const x1 = randomInt(2, 10), y1 = randomInt(2, 20), x2 = randomInt(2, 10);
    const k = y1 / x1;
    return { prompt: `y âˆ x. When x=${x1}, y=${y1}. Find y when x=${x2}.`, answer: Math.round(k * x2 * 100) / 100, type: 'number' };
  } else {
    const x1 = randomInt(2, 10), y1 = randomInt(2, 20), x2 = randomInt(2, 10);
    const k = x1 * y1;
    return { prompt: `y âˆ 1/x. When x=${x1}, y=${y1}. Find y when x=${x2}.`, answer: Math.round(k / x2 * 100) / 100, type: 'number' };
  }
}
function generateBattleQ_lineareq() {
  const x = randomInt(-10, 10);
  const a = randomInt(1, 10), b = randomInt(-20, 20);
  const y = a * x + b;
  return { prompt: `Solve: ${a}x + ${b} = ${y}. x = ?`, answer: x, type: 'number' };
}
function generateBattleQ_simul() {
  const x = randomInt(-5, 5), y = randomInt(-5, 5);
  const a1 = randomInt(1, 5), b1 = randomInt(1, 5);
  const a2 = randomInt(1, 5), b2 = randomInt(-5, 5);
  if (a1 * b2 === a2 * b1) return generateBattleQ_lineareq();
  const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
  return { prompt: `${a1}x + ${b1}y = ${c1} and ${a2}x + ${b2}y = ${c2}. x = ?`, answer: x, type: 'number' };
}
function generateBattleQ_quadratic() {
  const a = randomInt(1, 5), b = randomInt(-10, 10), c = randomInt(-10, 10);
  const x = randomInt(-5, 5);
  const y = a * x * x + b * x + c;
  return { prompt: `y = ${a}x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c}. Find y when x=${x}.`, answer: y, type: 'number' };
}
function generateBattleQ_qformula() {
  const r1 = randomInt(-8, 8), r2 = randomInt(-8, 8);
  const a = 1, b = -(r1 + r2), c = r1 * r2;
  return { prompt: `Solve x² ${b >= 0 ? '+' : ''}${b}x ${c >= 0 ? '+' : ''}${c} = 0. Smaller root?`, answer: Math.min(r1, r2), type: 'number' };
}
function generateBattleQ_funceval() {
  const a = randomInt(1, 10), b = randomInt(-10, 10), x = randomInt(-5, 5);
  return { prompt: `f(x) = ${a}x ${b >= 0 ? '+' : ''}${b}. f(${x}) = ?`, answer: a * x + b, type: 'number' };
}
function generateBattleQ_sequences() {
  const a = randomInt(1, 20), d = pick([-5, -3, -2, -1, 1, 2, 3, 5]);
  const n = randomInt(5, 15);
  const terms = [a, a + d, a + 2 * d, a + 3 * d];
  return { prompt: `${terms.join(', ')}, ... Find ${n}th term.`, answer: a + (n - 1) * d, type: 'number' };
}
function generateBattleQ_indices() {
  const base = randomInt(2, 10), m = randomInt(2, 6), n = randomInt(2, 6);
  return { prompt: `${base}^${m} × ${base}^${n} = ${base}^?`, answer: m + n, type: 'number' };
}
function generateBattleQ_surds() {
  const a = randomInt(2, 9), b = randomInt(2, 9);
  const n = a * a * b;
  return { prompt: `Simplify √${n} (as a√b, e.g. 3√2)`, answer: `${a}√${b}`, type: 'text' };
}
function generateBattleQ_log() {
  const base = pick([2, 3, 5, 10]), exp = randomInt(1, 5);
  const val = Math.pow(base, exp);
  return { prompt: `log base ${base} of ${val} = ?`, answer: exp, type: 'number' };
}
function generateBattleQ_binomial() {
  const n = randomInt(3, 8), r = randomInt(1, Math.min(n - 1, 4));
  let ans = 1;
  for (let i = 0; i < r; i++) ans = ans * (n - i) / (i + 1);
  return { prompt: `C(${n}, ${r}) = ?`, answer: ans, type: 'number' };
}
function generateBattleQ_complex() {
  const op = pick(['add', 'multiply']);
  const a1 = randomInt(-5, 5), b1 = randomInt(-5, 5), a2 = randomInt(-5, 5), b2 = randomInt(-5, 5);
  if (op === 'add') return { prompt: `(${a1}+${b1}i) + (${a2}+${b2}i) = ? (real part)`, answer: a1 + a2, type: 'number' };
  const re = a1 * a2 - b1 * b2, im = a1 * b2 + b1 * a2;
  return { prompt: `(${a1}+${b1}i) × (${a2}+${b2}i) = ? (real part)`, answer: re, type: 'number' };
}
function generateBattleQ_remfactor() {
  const a = randomInt(-5, 5), b = randomInt(1, 5);
  const c = randomInt(-10, 10);
  const remainder = a * b + c;
  return { prompt: `P(x) = ${a}x + ${c >= 0 ? '+' : ''}${c}. Remainder when ÷(x − ${b})?`, answer: remainder, type: 'number' };
}
function generateBattleQ_lineq() {
  const m = randomInt(-5, 5), c = randomInt(-10, 10);
  const x1 = randomInt(-3, 3), x2 = randomInt(-3, 3);
  const y1 = m * x1 + c, y2 = m * x2 + c;
  return { prompt: `Line through (${x1},${y1}) and (${x2},${y2}). Slope m = ?`, answer: m, type: 'number' };
}
function generateBattleQ_ineq() {
  const x = randomInt(-5, 5);
  const a = randomInt(1, 5);
  const b = randomInt(-20, 20);
  const rhs = a * x + b;
  return { prompt: `Solve: ${a}x ${b >= 0 ? '+' : ''}${b} < ${rhs + a}. x < ?`, answer: x + 1, type: 'number' };
}
function generateBattleQ_diff() {
  const n = randomInt(2, 5), a = randomInt(1, 10);
  return { prompt: `d/dx (${a}x^${n}) = ? (coeff of x^${n - 1})`, answer: a * n, type: 'number' };
}
function generateBattleQ_integ() {
  const n = randomInt(1, 4), a = randomInt(1, 10);
  return { prompt: `∫${a}x^${n} dx → coeff of x^${n + 1} = ?`, answer: a / (n + 1), type: 'number' };
}
function generateBattleQ_limits() {
  const a = randomInt(1, 5), b = randomInt(1, 5);
  return { prompt: `lim(x→0) (${a}x + ${b}) = ?`, answer: b, type: 'number' };
}
function generateBattleQ_angles() {
  const a1 = randomInt(20, 150), a2 = randomInt(20, 160 - a1);
  const a3 = 180 - a1 - a2;
  return { prompt: `Triangle angles: ${a1}°, ${a2}°, ?`, answer: a3, type: 'number' };
}
function generateBattleQ_triangles() {
  const a = randomInt(20, 70), b = randomInt(20, 160 - a - 10);
  return { prompt: `Triangle: two angles ${a}° and ${b}°. Third angle?`, answer: 180 - a - b, type: 'number' };
}
function generateBattleQ_pythag() {
  const triples = [[3,4,5],[5,12,13],[8,15,17],[7,24,25],[6,8,10],[9,12,15]];
  const [a, b, c] = pick(triples);
  const type = pick(['hyp', 'leg']);
  if (type === 'hyp') return { prompt: `Right △ legs ${a} and ${b}. Hypotenuse?`, answer: c, type: 'number' };
  return { prompt: `Right △ hyp=${c}, leg=${a}. Other leg?`, answer: b, type: 'number' };
}
function generateBattleQ_polygons() {
  const n = pick([3, 4, 5, 6, 7, 8, 9, 10, 12]);
  const interior = (n - 2) * 180 / n;
  return { prompt: `Regular ${n}-gon. Each interior angle?`, answer: Math.round(interior * 100) / 100, type: 'number' };
}
function generateBattleQ_circleth() {
  const angle = randomInt(20, 150);
  return { prompt: `Angle at centre = ${angle * 2}°. Angle at circumference?`, answer: angle, type: 'number' };
}
function generateBattleQ_coordgeom() {
  const x1 = randomInt(-5, 5), y1 = randomInt(-5, 5), x2 = randomInt(-5, 5), y2 = randomInt(-5, 5);
  const type = pick(['mid', 'dist']);
  if (type === 'mid') return { prompt: `Midpoint of (${x1},${y1}) and (${x2},${y2}) x-coord?`, answer: (x1 + x2) / 2, type: 'number' };
  const d = Math.round(Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2) * 100) / 100;
  return { prompt: `Distance (${x1},${y1}) to (${x2},${y2}) = ?`, answer: d, type: 'number' };
}
function generateBattleQ_section() {
  const x1 = randomInt(0, 10), y1 = randomInt(0, 10), x2 = randomInt(0, 10), y2 = randomInt(0, 10);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  return { prompt: `Section point of (${x1},${y1}) and (${x2},${y2}) — y-coord?`, answer: my, type: 'number' };
}
function generateBattleQ_bearings() {
  const angle = randomInt(10, 170);
  const bearing = (90 - angle + 360) % 360 || 360;
  return { prompt: `Bearing of point ${angle}° east of north = ?`, answer: bearing, type: 'number' };
}
function generateBattleQ_mensur() {
  const type = pick(['rect_area', 'circle_area', 'cyl_vol']);
  if (type === 'rect_area') {
    const l = randomInt(3, 20), w = randomInt(3, 20);
    return { prompt: `Rectangle ${l}×${w}. Area?`, answer: l * w, type: 'number' };
  } else if (type === 'circle_area') {
    const r = randomInt(2, 10);
    return { prompt: `Circle r=${r}. Area? (round to 1dp)`, answer: Math.round(Math.PI * r * r * 10) / 10, type: 'number' };
  } else {
    const r = randomInt(2, 8), h = randomInt(3, 15);
    return { prompt: `Cylinder r=${r}, h=${h}. Volume? (round to 1dp)`, answer: Math.round(Math.PI * r * r * h * 10) / 10, type: 'number' };
  }
}
function generateBattleQ_circmeasure() {
  const r = randomInt(3, 15), theta = pick([30, 45, 60, 90, 120]);
  const arc = Math.round(r * theta * Math.PI / 180 * 100) / 100;
  return { prompt: `Arc length: r=${r}, θ=${theta}° = ? (round to 1dp)`, answer: Math.round(arc * 10) / 10, type: 'number' };
}
function generateBattleQ_heron() {
  const a = randomInt(3, 12), b = randomInt(3, 12), c = a + randomInt(1, 3);
  const s = (a + b + c) / 2;
  const area = Math.round(Math.sqrt(s * (s - a) * (s - b) * (s - c)) * 100) / 100;
  return { prompt: `△ sides ${a},${b},${c}. Area? (round to 1dp)`, answer: Math.round(area * 10) / 10, type: 'number' };
}
function generateBattleQ_similarity() {
  const a = randomInt(3, 10), b = randomInt(3, 10);
  const k = randomInt(2, 4);
  return { prompt: `Scale factor ${k}. Side ${a} becomes ?`, answer: a * k, type: 'number' };
}
function generateBattleQ_congruence() {
  const criteria = ['SSS', 'SAS', 'ASA', 'RHS', 'AAS'];
  const c = pick(criteria);
  const wrong = criteria.filter(x => x !== c);
  const options = [c, ...wrong.slice(0, 3)].sort(() => Math.random() - 0.5);
  return { prompt: `Two triangles with two sides + included angle equal. Criterion?`, options, answer: options.indexOf(c), type: 'mcq' };
}
function generateBattleQ_transform() {
  const ops = ['Translation', 'Rotation', 'Reflection', 'Enlargement'];
  const o = pick(ops);
  const wrong = ops.filter(x => x !== o);
  const options = [o, ...wrong.slice(0, 3)].sort(() => Math.random() - 0.5);
  return { prompt: `A shape is moved keeping size and orientation same. Type?`, options, answer: options.indexOf(o), type: 'mcq' };
}
function generateBattleQ_prob() {
  const total = randomInt(4, 20), favorable = randomInt(1, total - 1);
  const g = gcd(favorable, total);
  return { prompt: `Probability: ${favorable} red out of ${total}. Simplify.`, answer: `${favorable/g}/${total/g}`, type: 'text' };
}
function generateBattleQ_stats() {
  const nums = Array.from({ length: 5 }, () => randomInt(1, 30));
  const sorted = [...nums].sort((a, b) => a - b);
  const median = sorted[2];
  return { prompt: `Find median of: ${nums.join(', ')}`, answer: median, type: 'number' };
}
function generateBattleQ_permcomb() {
  const type = pick(['P', 'C']);
  const n = randomInt(4, 8), r = randomInt(2, 4);
  let ans = 1;
  for (let i = 0; i < r; i++) ans *= (n - i);
  if (type === 'C') { let d = 1; for (let i = 1; i <= r; i++) d *= i; ans /= d; }
  return { prompt: `${type}(${n},${r}) = ?`, answer: ans, type: 'number' };
}
function generateBattleQ_matrix() {
  const a = randomInt(1, 9), b = randomInt(1, 9), c = randomInt(1, 9), d = randomInt(1, 9);
  return { prompt: `Matrix [[${a},${b}],[${c},${d}]]. Trace = ?`, answer: a + d, type: 'number' };
}
function generateBattleQ_vectors() {
  const ax = randomInt(-5, 5), ay = randomInt(-5, 5), bx = randomInt(-5, 5), by = randomInt(-5, 5);
  return { prompt: `(${ax},${ay}) + (${bx},${by}) = (x,y). x = ?`, answer: ax + bx, type: 'number' };
}
function generateBattleQ_dotprod() {
  const ax = randomInt(-5, 5), ay = randomInt(-5, 5), bx = randomInt(-5, 5), by = randomInt(-5, 5);
  return { prompt: `(${ax},${ay})·(${bx},${by}) = ?`, answer: ax * bx + ay * by, type: 'number' };
}
function generateBattleQ_trig() {
  const triples = [[3,4,5],[5,12,13],[8,15,17],[6,8,10],[9,12,15]];
  const [a, b, c] = pick(triples);
  const sub = pick(['find_hyp', 'find_leg']);
  if (sub === 'find_hyp') return { prompt: `Right △ legs ${a} and ${b}. Hypotenuse?`, answer: c, type: 'number' };
  return { prompt: `Right △ hyp=${c}, leg=${a}. Other leg?`, answer: b, type: 'number' };
}
function generateBattleQ_invtrig() {
  const angles = [30, 45, 60, 90];
  const a = pick(angles);
  return { prompt: `sinâ»¹(sin(${a}°)) = ?`, answer: a, type: 'number' };
}
// generateBattleQ_gk is defined earlier (line ~12311) using hoisted declaration
function generateBattleQ_vocab() {
  if (!vocabQuestions || !vocabQuestions.length) return generateBattleQ_gk();
  const q = pick(vocabQuestions);
  const correct = q.meaning;
  const others = vocabQuestions.filter(v => v.word !== q.word).slice(0, 3).map(v => v.meaning);
  const options = [correct, ...others].sort(() => Math.random() - 0.5);
  return { prompt: `What does "${q.word}" mean?`, options, answer: options.indexOf(correct), type: 'mcq' };
}
function generateBattleQ_linprog() {
  const x = randomInt(1, 5), y = randomInt(1, 5);
  const a = randomInt(1, 5), b = randomInt(1, 5);
  return { prompt: `Max Z = ${a}x + ${b}y at (${x},${y}). Z = ?`, answer: a * x + b * y, type: 'number' };
}
function generateBattleQ_conics() {
  const types = ['Circle', 'Parabola', 'Ellipse', 'Hyperbola'];
  const t = pick(types);
  const wrong = types.filter(x => x !== t);
  const options = [t, ...wrong.slice(0, 3)].sort(() => Math.random() - 0.5);
  return { prompt: `Which conic: x² + y² = 25?`, options, answer: options.indexOf('Circle'), type: 'mcq' };
}

const BATTLE_Q_GENERATORS = {
  addition: generateBattleQ_addition, multiply: generateBattleQ_multiply,
  basicarith: generateBattleQ_basicarith, hcflcm: generateBattleQ_hcflcm,
  primefactor: generateBattleQ_primefactor, squaring: generateBattleQ_squaring,
  sqrt: generateBattleQ_sqrt, rounding: generateBattleQ_rounding,
  decimals: generateBattleQ_decimals, bases: generateBattleQ_bases,
  stdform: generateBattleQ_stdform, sdt: generateBattleQ_sdt,
  fractionadd: generateBattleQ_fractionadd, ratio: generateBattleQ_ratio,
  percent: generateBattleQ_percent, profitloss: generateBattleQ_profitloss,
  banking: generateBattleQ_banking, gst: generateBattleQ_gst,
  shares: generateBattleQ_shares, variation: generateBattleQ_variation,
  lineareq: generateBattleQ_lineareq, simul: generateBattleQ_simul,
  quadratic: generateBattleQ_quadratic, qformula: generateBattleQ_qformula,
  funceval: generateBattleQ_funceval, sequences: generateBattleQ_sequences,
  indices: generateBattleQ_indices, surds: generateBattleQ_surds,
  log: generateBattleQ_log, binomial: generateBattleQ_binomial,
  complex: generateBattleQ_complex, remfactor: generateBattleQ_remfactor,
  lineq: generateBattleQ_lineq, ineq: generateBattleQ_ineq,
  diff: generateBattleQ_diff, integ: generateBattleQ_integ,
  limits: generateBattleQ_limits, angles: generateBattleQ_angles,
  triangles: generateBattleQ_triangles, pythag: generateBattleQ_pythag,
  polygons: generateBattleQ_polygons, circleth: generateBattleQ_circleth,
  coordgeom: generateBattleQ_coordgeom, section: generateBattleQ_section,
  bearings: generateBattleQ_bearings, mensur: generateBattleQ_mensur,
  circmeasure: generateBattleQ_circmeasure, heron: generateBattleQ_heron,
  similarity: generateBattleQ_similarity, congruence: generateBattleQ_congruence,
  transform: generateBattleQ_transform, prob: generateBattleQ_prob,
  stats: generateBattleQ_stats, permcomb: generateBattleQ_permcomb,
  matrix: generateBattleQ_matrix, vectors: generateBattleQ_vectors,
  dotprod: generateBattleQ_dotprod, trig: generateBattleQ_trig,
  invtrig: generateBattleQ_invtrig, gk: generateBattleQ_gk,
  vocab: generateBattleQ_vocab, linprog: generateBattleQ_linprog,
  conics: generateBattleQ_conics,
};

function generateSudokuBattleQ() {
  const { grid } = sudokuGenerate('easy');
  const hintType = pick(['row', 'col', 'box']);
  let r, c, hint;
  if (hintType === 'row') {
    r = randomInt(0, 8);
    const empties = [];
    for (let col = 0; col < 9; col++) if (grid[r][col] === 0) empties.push(col);
    if (!empties.length) return generateBattleQ_arithmetic();
    c = pick(empties);
    hint = `Row ${r + 1}`;
  } else if (hintType === 'col') {
    c = randomInt(0, 8);
    const empties = [];
    for (let row = 0; row < 9; row++) if (grid[row][c] === 0) empties.push(row);
    if (!empties.length) return generateBattleQ_arithmetic();
    r = pick(empties);
    hint = `Column ${c + 1}`;
  } else {
    const br = randomInt(0, 2) * 3, bc = randomInt(0, 2) * 3;
    const empties = [];
    for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) if (grid[br + dr][bc + dc] === 0) empties.push([br + dr, bc + dc]);
    if (!empties.length) return generateBattleQ_arithmetic();
    [r, c] = pick(empties);
    hint = `Box ${Math.floor(br / 3) * 3 + Math.floor(bc / 3) + 1}`;
  }
  return { prompt: 'What number fills the empty cell?', grid, row: r, col: c, answer: grid[r][c], hint, type: 'number' };
}

function startSudokuRace(room) {
  touchRoom(room);
  const { grid, solution } = sudokuGenerate('medium');
  room.sudokuPuzzle = grid;
  room.sudokuSolution = solution;
  room.sudokuRaceStart = Date.now();
  room.sudokuGrids = {};
  room.sudokuCompleted = {};
  for (const p of room.players) {
    room.sudokuGrids[p.socketId] = grid.map(row => [...row]);
  }
  io.to(room.code).emit('sudokuRaceStart', {
    puzzle: grid,
    raceStart: room.sudokuRaceStart,
  });
}

function endSudokuRace(room) {
  if (!room || room.state === 'ended') return;
  room.state = 'ended';
  const sol = room.sudokuSolution;
  const results = room.players.map(p => {
    const grid = room.sudokuGrids[p.socketId] || [];
    let errors = 0;
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++)
        if (sol[r][c] !== 0 && Number(grid[r]?.[c]) !== sol[r][c]) errors++;
    const completed = room.sudokuCompleted[p.socketId];
    return { id: p.socketId, name: p.name, errors, completed: !!completed, time: completed?.time || null };
  });
  results.sort((a, b) => {
    if (a.completed && !b.completed) return -1;
    if (!a.completed && b.completed) return 1;
    if (a.completed && b.completed) return a.time - b.time;
    return a.errors - b.errors;
  });
  const winner = results[0].errors === results[1].errors && results[0].time === results[1].time
    ? 'draw' : results[0].id;
  const scores = results.map(r => ({
    id: r.id, name: r.name, score: r.completed ? Math.max(100 - r.errors * 5, 10) : Math.max(50 - r.errors * 5, 0),
  }));
  io.to(room.code).emit('matchEnd', {
    winner,
    finalScores: scores,
    topic: room.topic,
    numQuestions: 1,
    history: [{
      round: 1,
      prompt: 'Sudoku Race',
      type: 'sudoku-race',
      players: results.map(r => ({
        id: r.id, name: r.name, correct: r.completed && r.errors === 0,
        time: r.time, errors: r.errors, completed: r.completed,
      })),
      winner: winner === 'draw' ? 'draw' : winner,
    }],
    players: room.players.map(p => ({ id: p.socketId, name: p.name })),
    sudokuResults: results,
  });
  rooms.delete(room.code);
}

function generateBattleQuestion(topic) {
  if (topic === 'sudoku') return generateSudokuBattleQ();
  const gen = BATTLE_Q_GENERATORS[topic];
  if (gen) return gen();
  return generateBattleQ_arithmetic();
}

function startRound(room) {
  touchRoom(room);
  const q = generateBattleQuestion(room.topic);
  room.currentQuestion = q;
  room.roundStartTime = Date.now();
  room.answers = {};
  room.round++;
  io.to(room.code).emit('roundStart', {
    prompt: q.prompt,
    options: q.options || null,
    type: q.type,
    round: room.round,
    total: room.numQuestions,
    duration: ROUND_DURATION_MS,
    streaks: room.streaks,
  });
  room.roundTimer = setTimeout(() => endRound(room), ROUND_DURATION_MS);
}

function endRound(room) {
  if (!room || room.state !== 'playing') return;
  clearTimeout(room.roundTimer);
  const q = room.currentQuestion;
  const results = {};
  let winner = null;
  let bestTime = Infinity;
  for (const p of room.players) {
    const ans = room.answers[p.socketId];
    if (ans !== undefined && ans.correct) {
      results[p.socketId] = { correct: true, time: ans.time };
      if (ans.time < bestTime) { bestTime = ans.time; winner = p.socketId; }
    } else {
      results[p.socketId] = { correct: false, time: room.answers[p.socketId]?.time || null };
    }
  }
  for (const p of room.players) {
    if (winner === p.socketId) p.score += 10 + Math.max(0, Math.round((ROUND_DURATION_MS - (results[p.socketId]?.time || 0)) / 1500));
    else if (results[p.socketId]?.correct) p.score += 5;
  }
  for (const p of room.players) {
    if (results[p.socketId]?.correct) {
      room.streaks[p.socketId] = (room.streaks[p.socketId] || 0) + 1;
    } else {
      room.streaks[p.socketId] = 0;
    }
  }
  const correctAnswer = q.type === 'mcq' ? q.options[q.answer] : q.answer;
  room.roundHistory.push({
    round: room.round,
    prompt: q.prompt,
    correctAnswer,
    type: q.type,
    players: room.players.map(p => ({
      id: p.socketId,
      name: p.name,
      correct: results[p.socketId]?.correct || false,
      time: results[p.socketId]?.time || null,
      answer: room.answers[p.socketId] != null ? (q.type === 'mcq' ? q.options[Number(room.answers[p.socketId].raw)] : room.answers[p.socketId].raw) : null,
    })),
    winner,
  });
  io.to(room.code).emit('roundResult', {
    winner,
    correctAnswer,
    scores: room.players.map(p => ({ id: p.socketId, name: p.name, score: p.score })),
    results,
    streaks: room.streaks,
    players: room.players.map(p => ({
      id: p.socketId,
      name: p.name,
      correct: results[p.socketId]?.correct || false,
      time: results[p.socketId]?.time || null,
    })),
  });
  room.currentQuestion = null;
  if (room.round >= room.numQuestions) {
    setTimeout(() => endMatch(room), 2500);
  } else {
    room.state = 'between_rounds';
    setTimeout(() => {
      if (room.state === 'between_rounds') { room.state = 'playing'; startRound(room); }
    }, 3000);
  }
}

function endMatch(room) {
  if (!room || room.state === 'ended') return;
  room.state = 'ended';
  const scores = room.players.map(p => ({ id: p.socketId, name: p.name, score: p.score }));
  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0].score > scores[1].score ? scores[0].id
    : scores[0].score === scores[1].score ? 'draw' : scores[1].id;
  io.to(room.code).emit('matchEnd', {
    winner,
    finalScores: scores,
    topic: room.topic,
    numQuestions: room.numQuestions,
    history: room.roundHistory,
    players: room.players.map(p => ({ id: p.socketId, name: p.name })),
    streaks: room.streaks,
  });
  rooms.delete(room.code);
}

io.on('connection', (socket) => {
  // Any event from a player counts as activity for their room, so live
  // matches and waiting rooms with a responsive host are never swept.
  socket.use((packet, next) => {
    touchRoom(rooms.get(socket.roomCode));
    next();
  });

  socket.on('getOpenRooms', () => {
    const openRooms = {};
    for (const topic of BATTLE_TOPICS) openRooms[topic] = [];
    for (const [code, room] of rooms) {
      if (room.state === 'waiting' && openRooms[room.topic]) {
        openRooms[room.topic].push({
          code,
          host: room.players[0]?.name || 'Player',
          numQuestions: room.numQuestions,
          players: room.players.length,
        });
      }
    }
    socket.emit('openRooms', openRooms);
  });

  socket.on('createRoom', ({ name, topic, numQuestions }, cb) => {
    const code = generateRoomCode();
    const nq = BATTLE_QUESTION_COUNTS.includes(numQuestions) ? numQuestions : 5;
    if (!BATTLE_TOPICS.includes(topic)) {
      return cb?.({ ok: false, error: `Unknown topic: ${topic}` });
    }
    const room = {
      code, topic,
      numQuestions: nq,
      players: [{ socketId: socket.id, name: (name || 'Player').slice(0, 20), score: 0, ready: false }],
      round: 0, state: 'waiting', currentQuestion: null, roundStartTime: 0, answers: {}, roundTimer: null,
      roundHistory: [], streaks: {},
      lastActivity: Date.now(),
    };
    rooms.set(code, room);
    socket.join(code);
    socket.roomCode = code;
    cb?.({ ok: true, code, players: room.players.map(p => ({ id: p.socketId, name: p.name })) });
    broadcastOpenRooms();
  });

  socket.on('joinRoom', ({ code, name }, cb) => {
    const room = rooms.get(code?.toUpperCase());
    if (!room) return cb?.({ ok: false, error: 'Room not found.' });
    if (room.players.length >= 2) return cb?.({ ok: false, error: 'Room is full.' });
    if (room.state !== 'waiting') return cb?.({ ok: false, error: 'Match already in progress.' });
    room.players.push({ socketId: socket.id, name: (name || 'Player').slice(0, 20), score: 0, ready: false });
    socket.join(code);
    socket.roomCode = code;
    io.to(code).emit('roomUpdate', {
      players: room.players.map(p => ({ id: p.socketId, name: p.name, ready: p.ready })),
      topic: room.topic,
    });
    cb?.({ ok: true, code, players: room.players.map(p => ({ id: p.socketId, name: p.name })) });
    broadcastOpenRooms();
  });

  socket.on('ready', () => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'waiting') return;
    const player = room.players.find(p => p.socketId === socket.id);
    if (player) player.ready = true;
    io.to(room.code).emit('roomUpdate', {
      players: room.players.map(p => ({ id: p.socketId, name: p.name, ready: p.ready })),
      topic: room.topic,
    });
    if (room.players.length === 2 && room.players.every(p => p.ready)) {
      room.state = 'playing';
      io.to(room.code).emit('matchStart', { topic: room.topic, rounds: room.numQuestions });
      broadcastOpenRooms();
      if (room.topic === 'sudoku') {
        setTimeout(() => startSudokuRace(room), 1500);
      } else {
        setTimeout(() => startRound(room), 1500);
      }
    }
  });

  socket.on('submitAnswer', ({ answer }) => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'playing' || !room.currentQuestion) return;
    if (room.answers[socket.id]) return;
    const q = room.currentQuestion;
    const time = Date.now() - room.roundStartTime;
    let correct = false;
    if (q.type === 'mcq') correct = Number(answer) === q.answer;
    else correct = Number(answer) === q.answer;
    room.answers[socket.id] = { correct, time, raw: answer };
    socket.to(room.code).emit('opponentAnswered', { playerId: socket.id, answeredCount: Object.keys(room.answers).length });
    if (Object.keys(room.answers).length >= 2) endRound(room);
  });

  socket.on('submitCell', ({ r, c, val }) => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'playing' || room.topic !== 'sudoku') return;
    if (!room.sudokuGrids?.[socket.id]) return;
    const num = Number(val);
    if (r < 0 || r > 8 || c < 0 || c > 8 || isNaN(num) || num < 0 || num > 9) return;
    if (room.sudokuPuzzle[r][c] !== 0) return;
    room.sudokuGrids[socket.id][r][c] = num;
    socket.to(room.code).emit('opponentCellUpdate', { r, c, val: num });
  });

  socket.on('sudokuComplete', () => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'playing' || room.topic !== 'sudoku') return;
    if (room.sudokuCompleted[socket.id]) return;
    const time = Date.now() - room.sudokuRaceStart;
    room.sudokuCompleted[socket.id] = { time };
    socket.to(room.code).emit('opponentFinished', { playerId: socket.id, time });
    if (Object.keys(room.sudokuCompleted).length >= 2) {
      endSudokuRace(room);
    } else {
      setTimeout(() => {
        if (room.state === 'playing' && Object.keys(room.sudokuCompleted).length < 2) {
          endSudokuRace(room);
        }
      }, 30000);
    }
  });

  socket.on('leave', () => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    room.players = room.players.filter(p => p.socketId !== socket.id);
    socket.leave(room.code);
    clearTimeout(room.roundTimer);
    if (room.players.length === 0) {
      rooms.delete(room.code);
    } else {
      io.to(room.code).emit('opponentLeft', { name: 'Opponent' });
      // Mark the room as ended so any leftover submit/ready events from
      // the leaving socket can't keep score flowing into a phantom match.
      room.state = 'ended';
    }
    socket.roomCode = null;
    broadcastOpenRooms();
  });

  socket.on('sendReaction', ({ emoji }) => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state === 'ended') return;
    socket.to(room.code).emit('opponentReaction', { emoji, from: socket.id });
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    const player = room.players.find(p => p.socketId === socket.id);
    room.players = room.players.filter(p => p.socketId !== socket.id);
    clearTimeout(room.roundTimer);
    if (room.players.length === 0) {
      rooms.delete(room.code);
    } else {
      io.to(room.code).emit('opponentLeft', { name: player?.name || 'Opponent' });
      // Same fix as in 'leave': don't delete the room out from under the
      // remaining player. Mark it ended so any in-flight events from the
      // disconnecting socket can't continue to mutate it.
      room.state = 'ended';
    }
    broadcastOpenRooms();
  });
});

// Global error handler — catches anything an individual route didn't handle
// itself (thrown errors, and in Express 5, rejected async handlers too).
// Must be registered after all routes. Logs full detail server-side but
// never leaks stack traces to the client.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  logger.error('http', `${req.method} ${req.originalUrl} ->`, err);
  if (res.headersSent) return;
  // Map common client-error statuses (and Express body-parser's
  // SyntaxError → 400) to a useful message instead of the misleading
  // 'Internal server error'. Anything we don't recognise still falls
  // through to 500.
  const status = err.status || 500;
  let message = 'Internal server error';
  if (status === 400) {
    message = err.type === 'entity.parse.failed' || err instanceof SyntaxError
      ? 'Invalid JSON body'
      : 'Bad request';
  } else if (status === 413) {
    message = 'Request body too large';
  } else if (status === 415) {
    message = 'Unsupported media type';
  }
  res.status(status).json({ error: message });
});

// Loads the two large question sets concurrently (Promise.all lets their
// internal per-file reads all overlap on libuv's thread pool, rather than
// finishing the ~991 GK files, then starting the ~7,600 vocab files) and
// assigns them into the module-level `questions`/`vocabQuestions` variables
// that every route closure below already references by name.
async function initData() {
  const [loadedQuestions, loadedVocab] = await Promise.all([
    loadJsonDir(questionsDir),
    loadVocabAsync(),
  ]);
  questions = loadedQuestions;
  vocabQuestions = loadedVocab;
  banks.gk = questions;
  banks.vocab = vocabQuestions;
}

if (require.main === module) {
  initData()
    .then(() => {
      httpServer.listen(PORT, '0.0.0.0', () => {
        console.log(`Tenali app running on http://0.0.0.0:${PORT}`);
      });
    })
    .catch((err) => {
      logger.error('startup', 'Failed to load question/vocab data:', err);
      process.exit(1);
    });
} else {
  // Required as a module (e.g. by tests) rather than run directly — still
  // populate the data so route handlers work, without starting the listener.
  initData().catch((err) => logger.error('startup', 'Failed to load question/vocab data:', err));
}

module.exports = app;
module.exports.io = io;
// Exposed for tests of the stale battle-room sweep.
module.exports.battleRooms = rooms;
module.exports.sweepStaleRooms = sweepStaleRooms;
module.exports.ROOM_IDLE_TIMEOUT_MS = ROOM_IDLE_TIMEOUT_MS;

