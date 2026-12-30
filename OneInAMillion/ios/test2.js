/* After closing and opening the app again: was the race remembered? Then it runs at normal speed for the screenshots. */
const sleep = ms => new Promise(r => setTimeout(r, ms)), $ = id => document.getElementById(id), o = window.oneInAMillion, races = o.save.races;
await sleep(27000); $('play').click(); await sleep(5000); $('start').click(); o.G.bot = 1; await sleep(14000);
return JSON.stringify({ reopened: true, races });
