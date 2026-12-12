import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeGatewayAnswer, describeSendAnswer, canCheckDelivery } from '../utils/smsLog.ts';

test('describes a Songbird answer by its text and status', () => {
  assert.equal(describeGatewayAnswer({ Status: '0', Text: 'ACCEPTD', Message_ID: '33403368' }), 'ACCEPTD (0)');
  assert.equal(describeGatewayAnswer({ Status: '4', Text: 'SENT' }), 'SENT (4)');
  assert.equal(describeGatewayAnswer({ Text: 'REJECTD' }), 'REJECTD');
});

test('adds the gateway reason when it says something new', () => {
  assert.equal(
    describeGatewayAnswer({ Status: '-59', Text: 'REJECTD', Message_ID: '-1', StatusDescription: 'IP Not Allowed' }),
    'REJECTD (-59): IP Not Allowed'
  );
  assert.equal(describeGatewayAnswer({ Status: '0', Text: 'ACCEPTD', StatusDescription: '' }), 'ACCEPTD (0)');
  assert.equal(describeGatewayAnswer({ Status: '4', Text: 'SENT', StatusDescription: 'sent' }), 'SENT (4)');
  assert.equal(describeGatewayAnswer({ Status: '7', StatusDescription: 'Low balance' }), 'Low balance (7)');
});

test('falls back to JSON for other shapes and is empty for nothing', () => {
  assert.equal(describeGatewayAnswer({ code: 7 }), '{"code":7}');
  assert.equal(describeGatewayAnswer({}), '');
  assert.equal(describeGatewayAnswer(null), '');
  assert.equal(describeGatewayAnswer('x'), '');
});

test('reads the send answer from provider_response.send', () => {
  assert.equal(describeSendAnswer({ provider_response: { send: { Status: '-59', Text: 'REJECTD' } } }), 'REJECTD (-59)');
  assert.equal(describeSendAnswer({ provider_response: {} }), '');
});

test('delivery can be checked only for a sent SMS with a gateway message id', () => {
  assert.equal(canCheckDelivery({ status: 3, provider_message_id: '33403368' }), true);
  assert.equal(canCheckDelivery({ status: 3, provider_message_id: '' }), false);
  assert.equal(canCheckDelivery({ status: 4, provider_message_id: '1' }), false);
  assert.equal(canCheckDelivery({ status: 1, provider_message_id: '' }), false);
});
