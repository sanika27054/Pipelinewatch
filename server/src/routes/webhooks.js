const router = require('express').Router();
const controller = require('../controllers/webhookController');
const validate = require('../middleware/validate');
const validateId = require('../middleware/validateId');
const verifySignature = require('../middleware/verifySignature');
const { webhookPayloadSchema } = require('../validators/schemas');

router.post(
  '/:pipelineId',
  validateId('pipelineId'),
  verifySignature,
  validate(webhookPayloadSchema),
  controller.receive
);

module.exports = router;
