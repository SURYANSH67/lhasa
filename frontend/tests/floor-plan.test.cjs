const test=require('node:test');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const {validatePlan,boundedForm,requestLimit,planLimit}=require('../src/lib/floorPlan.ts');

test('PNG and JPEG require decodable content',async()=>{
  for(const format of ['png','jpeg']){
    const bytes=await sharp({create:{width:32,height:32,channels:3,background:'white'}}).toFormat(format).toBuffer();
    assert.equal((await validatePlan(bytes)).mime,'image/'+format);
    assert.equal(await validatePlan(bytes.subarray(0,12)),null);
    assert.equal(await validatePlan(Buffer.concat([bytes,Buffer.alloc(planLimit)])),null);
  }
});
test('PDF framing and cross-reference offset',async()=>{
  const pdf=Buffer.from('%PDF-1.7\n1 0 obj\n<<>>\nendobj\nxref\n0 1\n0000000000 65535 f \ntrailer\n<< /Size 1 >>\n');
  assert.equal((await validatePlan(Buffer.concat([pdf,Buffer.from('startxref\n'+pdf.indexOf('xref')+'\n%%EOF')]))).mime,'application/pdf');
  assert.equal(await validatePlan(pdf),null);
  assert.equal(await validatePlan(Buffer.concat([pdf,Buffer.from('startxref\n99999\n%%EOF')])),null);
});
test('optional file and streamed body limit without content length',async()=>{
  const body=new FormData();
  body.set('name','Test');
  const request=()=>new Request('http://localhost',{method:'POST',body});
  assert.equal((await boundedForm(request())).get('plan'),null);
  body.set('plan',new Blob([Buffer.alloc(requestLimit)]),'plan.png');
  const large=request();
  assert.equal(large.headers.get('content-length'),null);
  assert.equal(await boundedForm(large),null);
});
