// Build a separate HTTPS-edge origin config only for an indexable export.
// Never overwrite the preview config. The upstream edge terminates TLS.
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { join } from "node:path";
export function launchConfig(dir) {
  const read = (file) => readFileSync(join(dir, file), "utf8");
  assert(
    existsSync(join(dir, "sitemap.xml")) &&
      read("robots.txt").includes(
        "Allow: /\nSitemap: https://www.usinesportsclub.ch/sitemap.xml",
      ),
  );
  for (const lang of ["fr", "en"])
    assert(!read(lang + "/index.html").includes("noindex"));
  const shared = readFileSync(
    new URL("../infra/preview.conf", import.meta.url),
    "utf8",
  );
  const server = shared
    .replace(
      " location = /redirects.conf",
      ` location = /api/contact {
   access_log off;
   limit_req zone=usine_form burst=3 nodelay;
   limit_req_status 429;
   client_max_body_size 16k;
   resolver 127.0.0.11 valid=10s ipv6=off;
   resolver_timeout 1s;
   set $contact_host contact;
   proxy_pass http://$contact_host:8081/api/contact;
   proxy_pass_request_headers off;
   proxy_set_header Origin $http_origin;
   proxy_set_header X-Usine-Client $usine_client;
   proxy_set_header Content-Type $content_type;
   proxy_read_timeout 25s;
 }
 location = /redirects.conf`,
    )
    .replace("server_name _;", "server_name www.usinesportsclub.ch;")
    .replace(
      'add_header X-Robots-Tag "noindex, nofollow, noarchive" always;',
      'add_header Strict-Transport-Security "max-age=86400" always;',
    )
    .replace(
      'add_header Cache-Control "no-store" always;',
      "add_header Cache-Control $usine_cache always;",
    );
  assert(!/noindex|noarchive/.test(server));
  return (
    `# The origin is bound to loopback only. The host TLS proxy overwrites X-Real-IP.
map $http_x_real_ip $usine_client {
 default $http_x_real_ip;
 "" $remote_addr;
}
limit_req_zone $usine_client zone=usine_form:1m rate=6r/m;
map $uri $usine_cache {
 default "no-cache";
 ~^/_next/static/ "public, max-age=31536000, immutable";
 ~^/(photos|share|films)/ "public, max-age=3600";
 /planning.json "no-store";
 /tarifs.json "no-store";
 /fr/abonnements/ "no-store";
 /en/memberships/ "no-store";
 /api/contact "no-store";
}
server { listen 80 default_server; server_name _; return 404; }
server {
 listen 80;
 server_name usinesportsclub.ch;
 location = / {return 301 https://www.usinesportsclub.ch/fr/$is_args$args;}
 include /etc/nginx/legacy-host.conf;
 location / {return 301 https://www.usinesportsclub.ch$request_uri;}
}
` + server
  );
}
export const aliasConfig = (dir) =>
  readFileSync(join(dir, "redirects.conf"), "utf8").replaceAll(
    'return 301 "/',
    'return 301 "https://www.usinesportsclub.ch/',
  );
