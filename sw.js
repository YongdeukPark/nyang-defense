// 오프라인 실행용 서비스 워커
// 인터넷이 되면 항상 새 버전을 받아 저장해 두고, 안 되면(비행기 안 등) 저장해 둔 것으로 실행
const CACHE = "nyang-971aa61f16"; // build.py가 빌드마다 바꿔 넣음 → 새 버전이 나오면 예전 저장본을 지움
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", (ev) => {
  // cache: "reload" → 브라우저가 들고 있는 예전 파일 말고 서버에서 새로 받음
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))));
  self.skipWaiting();
});

self.addEventListener("activate", (ev) => {
  ev.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (ev) => {
  if (ev.request.method !== "GET") return;
  // 인터넷 먼저 (3초 안에 안 오면 저장본), 받은 것은 저장해 둠
  // cache: "no-cache" → 사이트가 "10분 동안 다시 묻지 마" 해도 매번 서버에 바뀌었는지 물어봄 (안 바뀌었으면 짧은 응답만 옴)
  const fromNet = fetch(ev.request, { cache: "no-cache" }).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(ev.request, copy));
    }
    return res;
  });
  const fromCache = () => caches.match(ev.request, { ignoreSearch: true }).then((r) => r || caches.match("./index.html"));
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000)).then(() => fromCache());
  ev.respondWith(Promise.race([fromNet.catch(fromCache), timeout]).then((r) => r || fromNet));
});
