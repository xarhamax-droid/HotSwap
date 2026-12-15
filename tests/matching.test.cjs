const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const {tmpdir} = require('node:os');
const {createHash} = require('node:crypto');
const {resolve, save} = require('../node/hotswap.cjs');
const {sortedChoices} = require('../web/matching.js');

test('resolve compatible files, verify hashes and protect existing files', async t => {
  const folder = await fs.mkdtemp(path.join(tmpdir(), 'hotswap-'));
  const original = global.fetch;
  t.after(async () => {
    global.fetch = original;
    await fs.rm(folder, {recursive:true});
  });
  const input = path.join(folder,'old.jar');
  await fs.writeFile(input,'source');
  const file = {filename:'new.jar',url:'https://cdn.modrinth.com/new.jar',
    hashes:{sha512:createHash('sha512').update('verified').digest('hex')}};
  const release = {game_versions:['1.21'],loaders:['fabric'],version_type:'release',
    date_published:'2025-01-01',files:[file]};
  const versions = [{...release,loaders:['forge']},
    {...release,version_type:'beta',files:[{filename:'beta.jar'}]},release];
  const options = {category:'mods',target:'1.21',loader:'fabric'};
  assert.equal(sortedChoices(versions,{...options,target:'1.20'}).length,0);
  const responses = [{project_id:'id'},{project_type:'mod'},versions];
  global.fetch = async () => Response.json(responses.shift());
  assert.deepEqual(await resolve(input,options),file);
  global.fetch = async () => new Response('bad');
  await assert.rejects(save(file,folder), /SHA-512/);
  global.fetch = async () => new Response('verified');
  await save(file,folder);
  await assert.rejects(save(file,folder), {code:'EEXIST'});
  assert.equal(await fs.readFile(input,'utf8'),'source');
  assert.equal(await fs.readFile(path.join(folder,'new.jar'),'utf8'),'verified');
});
