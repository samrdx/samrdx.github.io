/*
 * Goat web shell service worker.
 *
 * Hand-written on purpose (no workbox dependency): the app is a local-first
 * SPA, so serving offline means precaching the whole build, not just the
 * shell. `npm run build:web` runs the export and then rewrites this file
 * inside dist/ with the full build file list (BUILD_FILES) and a content
 * build id (BUILD_ID). Until then this source version precaches the shell
 * only, which is a degraded-but-working state.
 *
 * Strategies:
 * - Navigations: network first, cached shell on failure. Users online get
 *   the fresh build; in airplane mode the precached shell keeps working.
 * - Everything else (hashed JS chunks, fonts, exercise photos, wasm):
 *   cache first. Hashed filenames make stale entries harmless, and a new
 *   build carries a new cache name so a deploy replaces the previous one.
 * - Remote fallbacks (e.g. free-exercise-db) stay online-only.
 */
const BUILD_ID = '756e811bb7ca';
const SHELL_CACHE_PREFIX = 'goat-shell-';
const RUNTIME_CACHE_PREFIX = 'goat-runtime-';
const SHELL_CACHE = `${SHELL_CACHE_PREFIX}${BUILD_ID}`;
const RUNTIME_CACHE = `${RUNTIME_CACHE_PREFIX}${BUILD_ID}`;
// Replaced by scripts/apply-sw-manifest.mjs inside dist/ after the export.
const BUILD_FILES = /* build 756e811bb7ca, 158 files */ ["_expo/static/js/web/[id]-573bb8d42eaa758ec5ff4c0c8954e4c0.js","_expo/static/js/web/[id]-8305f206adebb3a08ec2f76da447347c.js","_expo/static/js/web/[id]-b6d5d4456430916895e05f7c8070f9f6.js","_expo/static/js/web/__common-76703113b04b922d3d77a15adf8951d8.js","_expo/static/js/web/__expo-metro-runtime-8c088df87a31e4e6accd81c554ec290d.js","_expo/static/js/web/_layout-1f4d033e6f73c580791ccc49a77eb2a6.js","_expo/static/js/web/_layout-d8c83f12236bef533d61514d004cddf4.js","_expo/static/js/web/entry-b97580d6cc82e205bbac3e6c2451b1e1.js","_expo/static/js/web/exercise-picker-743ad481b9f2ed4d798ed09bc5d1aa34.js","_expo/static/js/web/gallery-b28377b9e79cc411d61eef7a82de01e3.js","_expo/static/js/web/history-0fc103f614092a2e9c46d0ad87f0841e.js","_expo/static/js/web/index-673200f110056e7f9600dc18c1d75ab9.js","_expo/static/js/web/settings-db2fc79b764ae8f4284846872da0612b.js","_expo/static/js/web/sqlite-856a35f5697aa29b9fbff618c1d4b6b2.js","assets/assets/exercises/Ab_Roller/0.4ff38ab9443f0c21b5438dbbcb69d9e6.jpg","assets/assets/exercises/Ab_Roller/1.1be377b573bf6a280c189df48e6a4f84.jpg","assets/assets/exercises/Arnold_Dumbbell_Press/0.a54944e39d4b94f131bc1dfe877d25ba.jpg","assets/assets/exercises/Arnold_Dumbbell_Press/1.789c917c502f48a21bdb67ddd25684fc.jpg","assets/assets/exercises/Barbell_Bench_Press_-_Medium_Grip/0.b5577214c21a2dc20efecff6f52bbcad.jpg","assets/assets/exercises/Barbell_Bench_Press_-_Medium_Grip/1.0b75f6259e152f834ecf22050741e3c9.jpg","assets/assets/exercises/Barbell_Curl/0.0fbc4f566c62088cff7e3a84a5952a31.jpg","assets/assets/exercises/Barbell_Curl/1.91cae96aed5aef60182e626b320a6b9e.jpg","assets/assets/exercises/Barbell_Deadlift/0.4487963f124aa02702ce38e4d57d83b6.jpg","assets/assets/exercises/Barbell_Deadlift/1.0283ad6497777226cc153c4ad52ad330.jpg","assets/assets/exercises/Barbell_Full_Squat/0.a00043339a8c33072cf9277c4e963aae.jpg","assets/assets/exercises/Barbell_Full_Squat/1.fca6af9e3f5e3eab4cdd59d38fa0e42b.jpg","assets/assets/exercises/Barbell_Hip_Thrust/0.cab09575451be4bb399bfa2807802762.jpg","assets/assets/exercises/Barbell_Hip_Thrust/1.11cdc6c86b64209479794c4f8ea40021.jpg","assets/assets/exercises/Barbell_Incline_Bench_Press_-_Medium_Grip/0.0ec3d2567909ef95d1921932b6ca4e8e.jpg","assets/assets/exercises/Barbell_Incline_Bench_Press_-_Medium_Grip/1.67470da17a3e1a951168d126d553e742.jpg","assets/assets/exercises/Bench_Dips/0.901516b69e83c24961628f6c5994c79c.jpg","assets/assets/exercises/Bench_Dips/1.6d38c3bf166c15227b18a17505e2bd40.jpg","assets/assets/exercises/Bent_Over_Barbell_Row/0.f03277660223d640ba0ca85235678ee1.jpg","assets/assets/exercises/Bent_Over_Barbell_Row/1.254e588aeece17ed6b1ae56fcc13690c.jpg","assets/assets/exercises/Butt_Lift_Bridge/0.9eeddb546b5ea7f24d6a630799ef2e12.jpg","assets/assets/exercises/Butt_Lift_Bridge/1.beb993f390baf2f17ccc521a61cad9aa.jpg","assets/assets/exercises/Butterfly/0.439fd21e48230d4f1fb4350948748654.jpg","assets/assets/exercises/Butterfly/1.646e0f11d4fe7349e116fb2e1e73a41b.jpg","assets/assets/exercises/Cable_Crunch/0.fb471a07fc141977225e19eaed53fbcb.jpg","assets/assets/exercises/Cable_Crunch/1.031775711d5db58bc4186f384283da77.jpg","assets/assets/exercises/Cable_Seated_Lateral_Raise/0.829fc581e5b0534aba9e264ca5106b4c.jpg","assets/assets/exercises/Cable_Seated_Lateral_Raise/1.9533e4b3c28788ca5ec62e198079a614.jpg","assets/assets/exercises/Calf_Press_On_The_Leg_Press_Machine/0.ccb614769c0281dbb517db09a741484e.jpg","assets/assets/exercises/Calf_Press_On_The_Leg_Press_Machine/1.c5476b4062734ce64336fba491d500d7.jpg","assets/assets/exercises/Chin-Up/0.6f6326293aedd84ef1e47b9194f7545d.jpg","assets/assets/exercises/Chin-Up/1.eb328e8bc339279f6623cebe114425dd.jpg","assets/assets/exercises/Close-Grip_Barbell_Bench_Press/0.bc1587bf230c9bffcab44dca4d6713f1.jpg","assets/assets/exercises/Close-Grip_Barbell_Bench_Press/1.7a64bed92b6ff323a76f2fa680b880f3.jpg","assets/assets/exercises/Dips_-_Chest_Version/0.507e997fffaf4fb4e7db6d4f5cf390b3.jpg","assets/assets/exercises/Dips_-_Chest_Version/1.f526d4ae732eb6d0341dcb94061a01b1.jpg","assets/assets/exercises/Dumbbell_Bench_Press/0.b2a82416ba297a3a6af2522a954abddc.jpg","assets/assets/exercises/Dumbbell_Bench_Press/1.f8a396caf9c9ab625f4d67beff2ab39c.jpg","assets/assets/exercises/Dumbbell_Bicep_Curl/0.0068e6346e9ec8563f7259c4442d7406.jpg","assets/assets/exercises/Dumbbell_Bicep_Curl/1.3568f40b710f40a1e82f988fcbd79f0c.jpg","assets/assets/exercises/Dumbbell_Flyes/0.c384fd7fdea2b202151a03bc1cdd0b78.jpg","assets/assets/exercises/Dumbbell_Flyes/1.2b7fa21f18bdbb7a3b4100e9017535b2.jpg","assets/assets/exercises/Dumbbell_Lunges/0.c66524813e340c4b90b6e07d014887d7.jpg","assets/assets/exercises/Dumbbell_Lunges/1.4eb77fead9aafef7e19ad53700bb3049.jpg","assets/assets/exercises/EZ-Bar_Curl/0.e20a029074e04d043c9ae26bb034cbe3.jpg","assets/assets/exercises/EZ-Bar_Curl/1.bcfacdac71a5971f8cb46230dc6cd28e.jpg","assets/assets/exercises/Face_Pull/0.4fb9400129625b47d6c123b55e994dd5.jpg","assets/assets/exercises/Face_Pull/1.d4ffc39c8d75ee16d62957b0702ac498.jpg","assets/assets/exercises/Farmers_Walk/0.8ddb4a5fb942e3b7786e8505f2afd9ba.jpg","assets/assets/exercises/Farmers_Walk/1.ea6bd6cb05c5b1a393c3a8c806578600.jpg","assets/assets/exercises/Front_Barbell_Squat/0.18c30e9fdebadfa53938a0a635a95059.jpg","assets/assets/exercises/Front_Barbell_Squat/1.c84e262f84ea732f0a4592723aebc7a4.jpg","assets/assets/exercises/Front_Dumbbell_Raise/0.4c854b7f7b2034fdb79b7de43962dd8c.jpg","assets/assets/exercises/Front_Dumbbell_Raise/1.c4e42a7c225aecf691a7eb06b88244c3.jpg","assets/assets/exercises/Goblet_Squat/0.1d1cba2f5a51eec51b7eb34f19fcbe1c.jpg","assets/assets/exercises/Goblet_Squat/1.52e4aca4e0c66dddc9ae8e769cca425b.jpg","assets/assets/exercises/Hammer_Curls/0.a66134134c812a8adca696d7608feb7a.jpg","assets/assets/exercises/Hammer_Curls/1.084ad1f00f2afd367b854b6484135de1.jpg","assets/assets/exercises/Hanging_Leg_Raise/0.0e019245bdc8f7bec8842632db073f1d.jpg","assets/assets/exercises/Hanging_Leg_Raise/1.9a7baef305da6482be6083082640061a.jpg","assets/assets/exercises/Incline_Dumbbell_Curl/0.39e4c21c670db414b7e7e79e4dbe286b.jpg","assets/assets/exercises/Incline_Dumbbell_Curl/1.1930764b0869225fd5ba17850fd9b1cb.jpg","assets/assets/exercises/Incline_Dumbbell_Press/0.d4e2e14153cd14f5684ffee62a1315bc.jpg","assets/assets/exercises/Incline_Dumbbell_Press/1.b4cfa2c77bc14477b1bc00335cd9b1c4.jpg","assets/assets/exercises/Leg_Extensions/0.57c94bf9cebbdbe3f0746ada39660f7b.jpg","assets/assets/exercises/Leg_Extensions/1.3daf165c72a33834ee00ffe0ae441453.jpg","assets/assets/exercises/Leg_Press/0.c7ee8428b14ceb33408c7e6090367a83.jpg","assets/assets/exercises/Leg_Press/1.9c78fe785c704dcd692fae7ece97472c.jpg","assets/assets/exercises/Lying_Leg_Curls/0.e8367cae0f58ad8de8985c918adb82d5.jpg","assets/assets/exercises/Lying_Leg_Curls/1.d6b315895bd4ee117b4890d74896d59f.jpg","assets/assets/exercises/Lying_Triceps_Press/0.165437a4a0788450b1faeb18f10c523a.jpg","assets/assets/exercises/Lying_Triceps_Press/1.d80319c1a5f65588a6156944982fca3a.jpg","assets/assets/exercises/One-Arm_Dumbbell_Row/0.6773434370fe798c7c25dcc6672402e2.jpg","assets/assets/exercises/One-Arm_Dumbbell_Row/1.82d98cdfc85aeb188277452e245327e5.jpg","assets/assets/exercises/One-Legged_Cable_Kickback/0.a0fc66c03e55fa415ff9b4ccb866ed83.jpg","assets/assets/exercises/One-Legged_Cable_Kickback/1.d52f69591307735f484877c06d7e7324.jpg","assets/assets/exercises/Plank/0.cc11a8088b2a026bef9b596e1b1c72bf.jpg","assets/assets/exercises/Plank/1.34ced67b72c3d064a5e3a981dca5c301.jpg","assets/assets/exercises/Pullups/0.495376dd3632bdc0e6e0942e2304a92a.jpg","assets/assets/exercises/Pullups/1.3afb766d32aa604ae77ab681c791e660.jpg","assets/assets/exercises/Romanian_Deadlift/0.c447ee977e6b6be8ffafa6726be83919.jpg","assets/assets/exercises/Romanian_Deadlift/1.c7157c19aaee5c30def28bdfb87e063b.jpg","assets/assets/exercises/Seated_Bent-Over_Rear_Delt_Raise/0.70d686554bd88fe81d763fe7f6dadded.jpg","assets/assets/exercises/Seated_Bent-Over_Rear_Delt_Raise/1.1e16c165f41ce3a52d4c9c4b4975dc60.jpg","assets/assets/exercises/Seated_Cable_Rows/0.c98c3493171a51104649f0fe4ed7a82d.jpg","assets/assets/exercises/Seated_Cable_Rows/1.4c31c9e27eb7cecfd30c22ab63c7b549.jpg","assets/assets/exercises/Seated_Calf_Raise/0.8204b544dcb3b22515b7347b2b27a9e5.jpg","assets/assets/exercises/Seated_Calf_Raise/1.3e567587acadacf700ebef49b093bdc7.jpg","assets/assets/exercises/Seated_Dumbbell_Press/0.e7e43b55254ea60936fbea2052387ad0.jpg","assets/assets/exercises/Seated_Dumbbell_Press/1.bd3a3bfc0265e7ae6b040e507b9630b1.jpg","assets/assets/exercises/Seated_Leg_Curl/0.a0e9bb18e19e8b6c590f37350b5ff29c.jpg","assets/assets/exercises/Seated_Leg_Curl/1.5dc543cd16cf135b8d0e981ad2c2a794.jpg","assets/assets/exercises/Side_Bridge/0.8a9a12dd11afd4520913da2121297258.jpg","assets/assets/exercises/Side_Bridge/1.66271f6495ef82686e57692ed2fcad88.jpg","assets/assets/exercises/Side_Lateral_Raise/0.a7a9fe3b93b44ee85c34c998541def26.jpg","assets/assets/exercises/Side_Lateral_Raise/1.2a696bfbb91d01db438d1acec1553594.jpg","assets/assets/exercises/Split_Squat_with_Dumbbells/0.eb8481cd61c6469b9de6dce5ec2c2329.jpg","assets/assets/exercises/Split_Squat_with_Dumbbells/1.f21c07e9739f1b07087826327bafab3f.jpg","assets/assets/exercises/Standing_Biceps_Cable_Curl/0.f2370c44d00881b2622a58f0d88ffc6a.jpg","assets/assets/exercises/Standing_Biceps_Cable_Curl/1.1dcf07fc56ef901639e69b228064921d.jpg","assets/assets/exercises/Standing_Calf_Raises/0.d37ef0cedbeb8181348568a5827fab6c.jpg","assets/assets/exercises/Standing_Calf_Raises/1.26eb83ab1cd905204573c2ce9b65513b.jpg","assets/assets/exercises/Standing_Military_Press/0.59e7656530dd5d3068f85bf069df525d.jpg","assets/assets/exercises/Standing_Military_Press/1.ba40ee6e041596c26823916dba95660d.jpg","assets/assets/exercises/Standing_Overhead_Barbell_Triceps_Extension/0.47d8fdfd228c8a583f562d110f454759.jpg","assets/assets/exercises/Standing_Overhead_Barbell_Triceps_Extension/1.3da678f808e6d7b20353c2e0787955df.jpg","assets/assets/exercises/Step-up_with_Knee_Raise/0.aa64e3cee3876ef7c7b7bb217c4566da.jpg","assets/assets/exercises/Step-up_with_Knee_Raise/1.b1007bb18b3828a838d14a76ec5bfe2b.jpg","assets/assets/exercises/Straight-Arm_Pulldown/0.5984b2f9222ac7592b28a59d516967c9.jpg","assets/assets/exercises/Straight-Arm_Pulldown/1.0449762fa06b0dfadcdcffaa0c2bec79.jpg","assets/assets/exercises/Thigh_Abductor/0.201f6eb595b72e532bdb7b95ac64a8d7.jpg","assets/assets/exercises/Thigh_Abductor/1.78627d58284f3f63b346713228d212be.jpg","assets/assets/exercises/Tricep_Dumbbell_Kickback/0.6ddfd0181bb0344135261afa9535f599.jpg","assets/assets/exercises/Tricep_Dumbbell_Kickback/1.9951bebb668246a0f37317be94cb985e.jpg","assets/assets/exercises/Triceps_Pushdown/0.aa26943a4998eea421b6d6b73f4afd33.jpg","assets/assets/exercises/Triceps_Pushdown/1.9203950a52b8a87c6b5ca5a032552ab6.jpg","assets/assets/exercises/Wide-Grip_Lat_Pulldown/0.ffc1932a51432c476ed1a8563ea52891.jpg","assets/assets/exercises/Wide-Grip_Lat_Pulldown/1.8a7c4d7c50188759048303d1fce66db9.jpg","assets/node_modules/@expo-google-fonts/barlow-condensed/600SemiBold/BarlowCondensed_600SemiBold.6917d6f7470c1aedebcfa8c66b5c2a37.ttf","assets/node_modules/@expo-google-fonts/barlow-condensed/700Bold/BarlowCondensed_700Bold.0abc11955dc269acff39ccd5921d6daa.ttf","assets/node_modules/@expo-google-fonts/inter/400Regular/Inter_400Regular.51b6ad87261f18b6433ec52871ddfabc.ttf","assets/node_modules/@expo-google-fonts/inter/500Medium/Inter_500Medium.137ab18bace28dd0bd83eb3b8ed2bc54.ttf","assets/node_modules/@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.a5f35888d2da465de352e0dcfaf33324.ttf","assets/node_modules/expo-router/assets/arrow_down.017bc6ba3fc25503e5eb5e53826d48a8.png","assets/node_modules/expo-router/assets/error.d1ea1496f9057eb392d5bbf3732a61b7.png","assets/node_modules/expo-router/assets/file.19eeb73b9593a38f8e9f418337fc7d10.png","assets/node_modules/expo-router/assets/forward.d8b800c443b8972542883e0b9de2bdc6.png","assets/node_modules/expo-router/assets/pkg.ab19f4cbc543357183a20571f68380a3.png","assets/node_modules/expo-router/assets/react-navigation/elements/back-icon-mask.0a328cd9c1afd0afe8e3b1ec5165b1b4.png","assets/node_modules/expo-router/assets/react-navigation/elements/back-icon.35ba0eaec5a4f5ed12ca16fabeae451d.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@2x.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@3x.png","assets/node_modules/expo-router/assets/react-navigation/elements/clear-icon.c94f6478e7ae0cdd9f15de1fcb9e5e55@4x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@2x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@3x.png","assets/node_modules/expo-router/assets/react-navigation/elements/close-icon.808e1b1b9b53114ec2838071a7e6daa7@4x.png","assets/node_modules/expo-router/assets/react-navigation/elements/search-icon.286d67d3f74808a60a78d3ebf1a5fb57.png","assets/node_modules/expo-router/assets/sitemap.412dd9275b6b48ad28f5e3d81bb1f626.png","assets/node_modules/expo-router/assets/unmatched.20e71bdf79e3a97bf55fd9e164041578.png","assets/node_modules/wa-sqlite/dist/wa-sqlite.929521d6e107108ed41c2a731fad8bab.wasm","index.html","metadata.json"];

async function precacheBuild() {
  const cache = await caches.open(SHELL_CACHE);
  // Individual puts, not addAll: one missing file must not abort the rest.
  // Relative to this worker's own location, so the same build works at the
  // domain root and under a hosting subpath (e.g. /goat/ on GitHub Pages).
  const urls = ['index.html', ...BUILD_FILES];
  await Promise.all(
    urls.map((path) =>
      cache.add(new Request(path, { cache: 'reload' })).catch((error) => {
        console.warn(`[goat-sw] precache miss ${path}:`, error);
      }),
    ),
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheBuild().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key.startsWith(SHELL_CACHE_PREFIX) || key.startsWith(RUNTIME_CACHE_PREFIX)) &&
                key !== SHELL_CACHE &&
                key !== RUNTIME_CACHE,
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') {
    return;
  }
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches
            .open(RUNTIME_CACHE)
            .then((cache) => cache.put(new Request('index.html'), copy));
          return response;
        })
        .catch(() =>
          caches
            .match(new Request('index.html'), { cacheName: SHELL_CACHE })
            .then((cached) => cached ?? caches.match(new Request('index.html'))),
        ),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});
