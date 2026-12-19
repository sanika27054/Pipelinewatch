const router = require('express').Router();
const controller = require('../controllers/pipelineController');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const requireAuth = require('../middleware/requireAuth');
const { pipelineSchema } = require('../validators/schemas');

router.use(requireAuth);
router.route('/').get(controller.list).post(validate(pipelineSchema), controller.create);

router.use('/:id', validateId('id'));
router
  .route('/:id')
  .get(controller.get)
  .put(validate(pipelineSchema), controller.update)
  .delete(controller.remove);

router.get('/:id/stats', controller.stats);
router.get('/:id/webhook', controller.webhookInfo);
router.post('/:id/webhook/rotate', controller.rotateWebhookSecret);
router.post('/:id/simulate', controller.simulate);

module.exports = router;
