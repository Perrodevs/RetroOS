// The programs that come with RetroCode.
export const samples = [
  {
    name: 'hello.js',
    body: `// Press Run, or Ctrl + Enter.
const name = 'world';
console.log(\`Hello, \${name}!\`);

for (let i = 1; i <= 5; i++) {
  console.log('*'.repeat(i));
}
`,
  },
  {
    name: 'primes.js',
    body: `// Every prime number up to a limit.
function primes(limit) {
  const found = [];
  for (let n = 2; n <= limit; n++) {
    if (found.every((p) => n % p !== 0)) found.push(n);
  }
  return found;
}

const list = primes(100);
console.log(list);
console.log('There are', list.length);

// When it finishes, type  primes(30)  in the console.
`,
  },
  {
    name: 'rocket.js',
    body: `// sleep() waits without freezing anything.
async function launch() {
  for (let n = 5; n > 0; n--) {
    console.log(n + '...');
    await sleep(600);
  }
  console.log('   ^');
  console.log('  / \\\\');
  console.log('  | |');
  console.log('  /_\\\\   Lift-off!');
}

launch();
`,
  },
  {
    name: 'fireworks.html',
    body: `<!-- Click anywhere on the night sky. -->
<style>
  body { margin: 0; background: #0b1026; overflow: hidden; }
</style>
<canvas id="sky"></canvas>

<script>
  const ctx = sky.getContext('2d');
  let sparks = [];

  function resize() {
    sky.width = innerWidth;
    sky.height = innerHeight;
  }
  resize();
  onresize = resize;

  function burst(x, y) {
    const hue = Math.random() * 360;
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 6.28;
      const v = Math.random() * 4;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 60, hue });
    }
  }
  onclick = (e) => burst(e.clientX, e.clientY);
  setInterval(() => {
    burst(Math.random() * innerWidth, Math.random() * innerHeight * 0.6);
  }, 900);

  function frame() {
    ctx.fillStyle = '#0b102633';
    ctx.fillRect(0, 0, sky.width, sky.height);
    for (const s of sparks) {
      s.x += s.vx;
      s.y += s.vy += 0.04;
      s.life--;
      ctx.fillStyle = \`hsl(\${s.hue} 100% \${40 + s.life * 0.6}%)\`;
      ctx.fillRect(s.x, s.y, 3, 3);
    }
    sparks = sparks.filter((s) => s.life > 0);
    requestAnimationFrame(frame);
  }
  frame();
</script>
`,
  },
];
