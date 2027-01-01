import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Independent verification with the system unzip utility.
export function readZip(bytes) {
 const dir=mkdtempSync(join(tmpdir(),"zip-test-"));
 try {
  const file=join(dir,"test.zip");
  writeFileSync(file,bytes);
  execFileSync("unzip",["-tq",file],{stdio:"pipe"});
  const names=execFileSync("unzip",["-Z1",file],{encoding:"utf8"}).trim().split("\n").filter(Boolean);
  const out=new Map();
  for(const name of names)out.set(name,execFileSync("unzip",["-p",file,name],{maxBuffer:100*1024*1024}));
  assert.equal(out.size,names.length);
  return out;
 } finally {rmSync(dir,{recursive:true,force:true});}
}
