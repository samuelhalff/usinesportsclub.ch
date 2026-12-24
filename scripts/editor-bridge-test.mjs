// Connect the actual app tools to an isolated Node package. Only the CRM identity is simulated.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createServer } from "node:net";
const pkg = resolve(process.argv[2]),
  app = resolve(process.argv[3]);
const server = createServer().listen(0, "127.0.0.1");
await once(server, "listening");
const port = server.address().port;
server.close();
const dir = mkdtempSync(join(tmpdir(), "site-bridge-"));
const file = join(
  app,
  "src/lib/site-bridge-" + randomBytes(6).toString("hex") + ".test.ts",
);
const env = {
  ...process.env,
  SITE_EDITOR_SECRET: randomBytes(32).toString("hex"),
  SITE_EDITOR_DIR: dir,
  PORT: String(port),
  SITE_LEAD_SECRET: "",
  SITE_ADMIN_PARTNER_IDS: "",
};
const child = spawn(process.execPath, ["server.mjs"], {
  cwd: pkg,
  env,
  stdio: "inherit",
});
try {
  writeFileSync(
    file,
    `import {expect,it,vi} from "vitest";
import http from "node:http";
import {clubEvents} from "./club-events";
import {reviewSiteDraft,SITE_READ,SITE_WRITE} from "./mcp-site";
import {needsAgreement} from "./assistant-rules";
vi.mock("server-only",()=>({}));
vi.mock("./staff",()=>({getStaffRoles:async()=>["direction"],canUseCrm:()=>true}));
vi.mock("./mcp-staff-kit",()=>({tool:x=>x,direction:r=>r.includes("direction"),ToolError:class extends Error{}}));
const request=(path,opts={})=>new Promise((ok,fail)=>{
 const req=http.request({hostname:"127.0.0.1",port:${port},path,method:opts.method||"GET",headers:{...opts.headers,host:"www.usinesportsclub.ch"}},r=>{
 const chunks=[];r.on("data",c=>chunks.push(c)).on("end",()=>ok(new Response(Buffer.concat(chunks),{status:r.statusCode})))});
 req.on("error",fail); req.end(opts.body);
});
it("direction → brouillon externe → carte de gestion → événement bilingue",async()=>{
 const ctx={me:{roles:["direction"],id:71},scopes:["crm:read","crm:write"],inApp:false};
 vi.stubGlobal("fetch",(url,opts)=>{expect(url).toBe("https://www.usinesportsclub.ch/api/site-editor");return request("/api/site-editor",opts)});
 const read=()=>SITE_READ.faire({page:"agenda"},ctx);
 const {version}=await read();
 const item={cible:"agenda/test-agenda",diffusion:"site_et_app",participation:"tous",titre_fr:"Sortie test",titre_en:"Test outing",fr:"Départ devant le club.",en:"Start at the club.",debut:"2090-01-12T08:00:00+01:00",fin:"2090-01-12T10:00:00+01:00",lieu:"Genève"};
 const batch=SITE_WRITE.find(t=>t.nom==="site_lot");
 const publish=SITE_WRITE.find(t=>t.nom==="site_publier");
 const {brouillon}=await batch.faire(batch.schema.parse({version,modifications:[item]}),ctx);
 expect(needsAgreement(publish.nom)).toBe(true);
 await expect(publish.faire({brouillon},ctx)).rejects.toThrow();
 expect((await read()).contenu[item.cible]).toBeUndefined();
 const internal={...ctx,inApp:true};
 await expect(reviewSiteDraft(ctx,{})).rejects.toThrow();
 expect((await reviewSiteDraft(internal,{})).drafts[0].brouillon).toBe(brouillon);
 expect((await reviewSiteDraft(internal,{brouillon,lang:"en"})).html).toContain(item.titre_en);
 expect(await (await request("/fr/agenda/")).text()).not.toContain(item.titre_fr);
 const card=await publish.resume({brouillon},internal);
 expect(card.lignes[0]).toContain(item.titre_fr);
 expect((await publish.faire({brouillon},internal)).publie).toBe(true);
 expect(await (await request("/fr/agenda/")).text()).toContain(item.titre_fr);
 await expect(reviewSiteDraft(internal,{brouillon,lang:"en"})).rejects.toThrow();
 const privateDraft=await batch.faire(batch.schema.parse({version:(await read()).version,modifications:[{...item,cible:"agenda/secret",titre_fr:"Confidentiel",diffusion:"membres",participation:"membres"}]}),ctx);
 const ref={brouillon:privateDraft.brouillon};
 expect((await publish.resume(ref,internal)).lignes[0]).toContain("App privée");
 expect((await publish.faire(ref,internal)).publie).toBe(true);
 expect(await (await request("/fr/agenda/")).text()).not.toContain("Confidentiel");
 expect((await clubEvents(async()=>true)).map(e=>e.id)).toEqual(["test-agenda","secret"]);
 expect((await clubEvents(async()=>false)).map(e=>e.id)).toEqual(["test-agenda"]);
 expect(await (await request("/en/events/")).text()).toContain(item.titre_en);
 await expect(publish.faire({brouillon},internal)).rejects.toThrow();
});
`,
    { flag: "wx" },
  );
  const tests = spawn(
    join(app, "node_modules/.bin/vitest"),
    ["run", file.slice(app.length + 1)],
    { env, cwd: app, stdio: "inherit" },
  );
  const [code] = await once(tests, "exit");
  if (code !== 0) throw Error("Bridge failed");
} finally {
  child.kill();
  rmSync(file, { force: true });
  rmSync(dir, { recursive: true, force: true });
}
