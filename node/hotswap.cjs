const fs = require('node:fs/promises');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {CATS, chooseFile, sortedChoices} = require('../web/matching.js');

const api = 'https://api.modrinth.com/v2';
const agent = 'xarhamax-droid/Hotswap/1.0.0 (github.com/xarhamax-droid/mc_updator)';
const usage = 'node node/hotswap.cjs FOLDER TARGET mods|resourcepacks|shaders LOADER [--out DIRECTORY]';
const loaders = {mods:['fabric','forge','neoforge','quilt'], shaders:['any','iris','optifine'], resourcepacks:['any']};
const hash = (algorithm, bytes) => createHash(algorithm).update(bytes).digest('hex');

async function request(url) {
  const response = await fetch(url, {headers:{'User-Agent':agent}, signal:AbortSignal.timeout(60000)});
  if (!response.ok) throw Error(response.status === 404 ? 'no exact match' : 'HTTP ' + response.status);
  return response;
}
async function json(route) {
  return (await request(api + route)).json();
}
async function resolve(input, options) {
  const digest = hash('sha1', await fs.readFile(input));
  const match = await json('/version_file/' + digest + '?algorithm=sha1');
  const route = '/project/' + encodeURIComponent(match.project_id);
  const category = CATS[options.category];
  if ((await json(route)).project_type !== category.project) throw Error('different project category');
  const query = new URLSearchParams({game_versions:JSON.stringify([options.target])});
  const versions = await json(route + '/version?' + query);
  const [best] = sortedChoices(versions, options);
  if (!best) throw Error('no compatible release');
  return chooseFile(best, category.ext);
}
async function save(file, folder) {
  if (/[\\/:*?"<>|\x00-\x1f]/.test(file.filename)) throw Error('invalid filename');
  if (new URL(file.url).origin !== 'https://cdn.modrinth.com') throw Error('unexpected download host');
  const data = Buffer.from(await (await request(file.url)).arrayBuffer());
  if (hash('sha512', data) !== file.hashes.sha512) throw Error('missing or mismatched SHA-512');
  await fs.mkdir(folder, {recursive:true});
  await fs.writeFile(path.join(folder, file.filename), data, {flag:'wx'});
}
async function main(args) {
  const [folder,target,category,loader,flag,out] = args;
  if (folder === '--help') return console.log(usage);
  if (!Object.hasOwn(loaders, category) || !loaders[category].includes(loader) ||
      !(args.length === 4 || (args.length === 6 && flag === '--out' && out))) throw Error(usage);
  if (out && path.resolve(folder) === path.resolve(out)) throw Error('choose a separate output folder');
  const files = (await fs.readdir(folder,{withFileTypes:true})).filter(
    entry => entry.isFile() && entry.name.toLowerCase().endsWith(CATS[category].ext));
  if (!files.length) throw Error('no matching ' + CATS[category].ext + ' files');
  for (const {name} of files) {
    try {
      const file = await resolve(path.join(folder,name), {category,target,loader,platform:loader});
      if (out) await save(file,out);
      console.log(name, '->', file.filename);
    } catch (error) {
      console.error(name, '-', error.message);
      process.exitCode = 1;
    }
  }
}
if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = {resolve, save};
