'use strict';
// Second-wave head-to-head pairs (December 2026 batch 2). Appended after the
// first batch so earlier guide ids stay stable.
const G = require('./gpu.cjs');
const C = require('./cpu.cjs');
const P = require('./phone.cjs');

const GPU = `rtx5090:rtx5080 rtx5090:rtx4080 rtx5080:rx7900xt rtx5070ti:rtx4070ti rtx5070ti:rx7900gre rtx5070:rtx4060ti16 rtx5070:rtx3060ti rtx5070:rx6800xt
rtx5060:rtx3060ti rtx5060:rtx3070 rtx5060:rx6600 rtx5060:rx6700xt rtx5060:rtx4060ti rtx5050:rtx3060 rtx5050:gtx1660s rtx5050:rx6600
rx9070xt:rtx3080 rx9070xt:rtx4070s rx9070xt:rtx3090 rx9070:rtx4070tis rx9070:rx6800xt rx9070:rtx3080
rx9060xt16:rx7700xt rx9060xt16:rtx3060ti rx9060xt16:rx6600xt rx9060xt16:rtx5050 rx9070gre:rtx5060ti16 rx9070gre:rx6800
rtx4090:rx7900xt rtx4080:rx6950xt rtx4070ti:rtx3090 rtx4070:rtx2080ti rtx4060ti:rtx2080s rtx4060:rtx3070 rtx4060:rx7600xt rtx4060:gtx1070
rx7800xt:rtx3080 rx7800xt:rtx4060ti16 rx7700xt:rx6800 rx7600:gtx1660s rx7600:rtx2060 rx7600xt:rtx4060ti16
rtx3080:rtx2080ti rtx3080:gtx1080ti rtx3070:rtx2070s rtx3060ti:rtx2070s rtx3060:gtx1660s rtx3060:rx6700xt rtx3060:arca750 rtx3050:gtx1650
rx6700xt:rtx3070 rx6600xt:rtx3060ti rx6800:rtx3070ti rx6600:gtx1660s rx6600:rx580
rtx2070s:gtx1080ti rtx2060:gtx1070 rtx2060:gtx1080 gtx1660s:rx580 gtx1650:rx570 gtx1070:rx580 gtx1080:rtx2070 rx5700xt:gtx1080ti rx5700xt:rtx2060s`;

const CPU = `9800x3d:7950x3d 9800x3d:9900x 9800x3d:7600x 9800x3d:i714700k 9800x3d:9600x 7800x3d:7950x3d 7800x3d:9700x 7800x3d:i514600k 7800x3d:7600x 7800x3d:9600x
9600x:i514400f 9600x:5600x 9600x:7500f 9700x:5800x3d 9700x:9600x 9700x:i514600k 7600x:5600x 7600:5700x3d 7600:i512400f 5600x:i512400f
5800x3d:7600 5800x3d:9600x 5700x3d:7600x 5600x:i510400f 5950x:7950x 5900x:7900x 3600:5500 3700x:5700x 5800x3d:5900x 5700x3d:5800x
ultra7265k:i913900k ultra7265k:9900x ultra5245k:7600x ultra5245k:9600x ultra9285k:7950x i514600k:7700x i514400f:5600x i514400f:7600 i512400f:3600 i512600k:7600x
i713700k:7700x i913900k:7950x3d i914900k:7950x3d i99900k:5800x3d i78700k:5600x i77700k:5600 i74790k:5600 i76700k:5600x i510400f:5600 2600x:5600
1600:5600 1600:5700x3d 7900x:7900x3d 9950x:9900x`;

const PHONE = `iphone-16:iphone-14-pro iphone-16:iphone-15-pro-max iphone-16:iphone-12-pro iphone-16:iphone-11-pro iphone-16:iphone-x iphone-16:iphone-8 iphone-16-pro:iphone-12-pro iphone-16-pro:iphone-11-pro iphone-16-pro:iphone-x
iphone-17-pro:iphone-13-pro iphone-17-pro:iphone-12-pro iphone-17-pro:iphone-13 iphone-17-pro-max:iphone-11-pro-max iphone-17-pro-max:iphone-16-pro iphone-17-pro-max:iphone-8-plus iphone-15-pro-max:iphone-13-pro iphone-15-pro-max:iphone-16
iphone-13:iphone-14-pro iphone-13:iphone-x iphone-13:iphone-8 iphone-13-pro:iphone-14-pro iphone-13-pro:iphone-x iphone-13-pro-max:iphone-16-pro iphone-11:iphone-8 iphone-11:iphone-14-pro iphone-xr:iphone-xs iphone-xs:iphone-11-pro
galaxy-s25:iphone-13 galaxy-s25:pixel-8-pro galaxy-s25:pixel-6 galaxy-s25:iphone-14-pro galaxy-s25:galaxy-z-flip3 galaxy-s25:galaxy-s21-fe galaxy-s23-ultra:galaxy-s21-ultra galaxy-s23-ultra:pixel-9-pro galaxy-s23-ultra:iphone-13-pro-max
galaxy-s22-ultra:iphone-15-pro-max galaxy-s22-ultra:pixel-8-pro galaxy-s21-ultra:iphone-13-pro-max galaxy-s20-ultra:galaxy-s22-ultra pixel-9:iphone-13 pixel-9:galaxy-s22 pixel-9:pixel-8-pro pixel-9:pixel-6a pixel-9-pro:iphone-15-pro-max
pixel-9-pro:galaxy-s23-ultra pixel-8-pro:pixel-6-pro pixel-7-pro:iphone-13-pro-max pixel-6a:iphone-12-mini pixel-6a:galaxy-s21-fe pixel-5:iphone-12-mini pixel-5:iphone-13 galaxy-z-flip3:iphone-13 galaxy-z-flip3:pixel-6
galaxy-s21-fe:iphone-13 galaxy-s21-fe:pixel-6 galaxy-a23-5g:iphone-13 oneplus-7-pro:iphone-11-pro-max galaxy-s10:galaxy-s22 galaxy-s8:galaxy-s21 galaxy-s3:iphone-6 iphone-6:iphone-12-mini iphone-7:iphone-x`;

function expand(list, records, existing, label) {
  const byId = new Map(records.map(r => [r.id, r]));
  const taken = new Set(existing.map(([a, b]) => [a.id, b.id].sort().join(':')));
  const out = [];
  for (const token of list.split(/\s+/).filter(Boolean)) {
    const [x, y] = token.split(':');
    const key = [x, y].sort().join(':');
    if (taken.has(key)) continue;
    const a = byId.get(x), b = byId.get(y);
    if (!a || !b) throw new Error(`Unknown ${label} in pair ${token}`);
    taken.add(key);
    out.push([a, b]);
  }
  return out;
}

const gpuPairs = gpus => expand(GPU, gpus, G.pairs(gpus), 'GPU');
const cpuPairs = cpus => expand(CPU, cpus, C.pairs(cpus), 'CPU');

const phonePairs = phones => expand(PHONE, phones, P.pairs(phones).concat([['iphone-16', 'iphone-16-pro'], ['iphone-16', 'pixel-9']].map(([a, b]) => [{ id: a }, { id: b }])), 'phone');

module.exports = { gpuPairs, cpuPairs, phonePairs };
