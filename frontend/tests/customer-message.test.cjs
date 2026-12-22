const test = require('node:test');
const assert = require('node:assert/strict');
const {customerMessage} = require('../src/lib/customerMessage.ts');

test('Vastu template keeps the expected field order after JSON storage',()=>{
  const variables={instructions:'Join online',reference:'B1',time:'10 AM IST',name:'Client',type:'Online'};
  const message=customerMessage('whatsapp',{consent:true,templateKey:'booking',variables});
  assert.deepEqual(message.parameters,['Client','Online','10 AM IST','B1','Join online']);
});
test('No preview or delivery for missing consent or incomplete content',()=>{
  assert.equal(customerMessage('email',{variables:{subject:'Test',body:'Hello'}}),null);
  assert.equal(customerMessage('email',{consent:true,variables:{subject:'Test'}}),null);
  assert.equal(customerMessage('whatsapp',{consent:true,templateKey:'booking',variables:{name:'Test'}}),null);
});
