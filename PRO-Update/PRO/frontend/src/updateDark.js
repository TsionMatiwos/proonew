const fs = require('fs');
const path = require('path');
const dir = 'src';

function walk(d) {
    let res = [];
    const files = fs.readdirSync(d);
    for (const f of files) {
        const p = path.join(d, f);
        if (fs.statSync(p).isDirectory()) res = res.concat(walk(p));
        else if (p.endsWith('.jsx')) res.push(p);
    }
    return res;
}

const files = walk(dir);
let count = 0;

for (const f of files) {
    let content = fs.readFileSync(f, 'utf8');
    let original = content;

    // Catch hardcoded light colors that are still in the true branch of isDark
    content = content.replace(/(isDark\s*\?\s*)(["'`])(.*?)(\2)(\s*:\s*)(["'`])(.*?)(\6)/g, (match, prefix, q1, darkStr, q1end, colon, q2, lightStr, q2end) => {
        let newDarkStr = darkStr;

        // Catch previously introduced or hardcoded light grey / white backgrounds
        newDarkStr = newDarkStr.replace(/bg-slate-100(\/\d+)?/g, 'bg-slate-900/60');
        newDarkStr = newDarkStr.replace(/bg-slate-200(\/\d+)?/g, 'bg-slate-800/80');
        newDarkStr = newDarkStr.replace(/bg-slate-50(\/\d+)?/g, 'bg-slate-900/60');
        newDarkStr = newDarkStr.replace(/bg-zinc-100(\/\d+)?/g, 'bg-slate-900/60');
        newDarkStr = newDarkStr.replace(/bg-zinc-50(\/\d+)?/g, 'bg-slate-900/60');
        newDarkStr = newDarkStr.replace(/bg-white(\/\d+)?/g, 'bg-slate-900/60');

        // Also fix any blinding dark text that should be light
        newDarkStr = newDarkStr.replace(/text-slate-900/g, 'text-white');
        newDarkStr = newDarkStr.replace(/text-slate-800/g, 'text-slate-100');
        newDarkStr = newDarkStr.replace(/text-slate-700/g, 'text-slate-200');

        return prefix + q1 + newDarkStr + q1end + colon + q2 + lightStr + q2end;
    });

    if (original !== content) {
        fs.writeFileSync(f, content, 'utf8');
        count++;
    }
}

console.log('Fixed remaining white cards in ' + count + ' files for dark mode.');
