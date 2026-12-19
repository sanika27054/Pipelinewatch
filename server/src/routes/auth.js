const router = require('express').Router();
const controller = require('../controllers/authController');
const requireAuth = require('../middleware/requireAuth');
const validate = require('../middleware/validate');
const { loginSchema, registerSchema } = require('../validators/schemas');

router.post('/register', validate(registerSchema), controller.register);
router.post('/login', validate(loginSchema), controller.login);
router.get('/me', requireAuth, controller.me);
router.post('/logout', controller.logout);

module.exports = router;
