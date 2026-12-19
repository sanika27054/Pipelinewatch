const router = require('express').Router();
const controller = require('../controllers/buildController');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const { buildQuerySchema } = require('../validators/schemas');
const requireAuth = require('../middleware/requireAuth');

router.use(requireAuth);
router.get('/', validate(buildQuerySchema, 'query'), controller.list);
router.get('/:id', validateId('id'), controller.get);

module.exports = router;
