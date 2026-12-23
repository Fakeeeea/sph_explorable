'use strict'
const poly6 = (r, h = 1) => r < h ? 4 / (PI * h ** 8) * (h * h - r * r) ** 3 : 0;
const poly6Grad = (r, h = 1) => r < h ? -24 / (PI * h ** 8) * r * (h * h - r * r) ** 2 : 0;
const spikyGrad = (r, h = 1) => r < h ? -30 / (PI * h ** 5) * (h - r) ** 2 : 0;
const viscLap = (r, h = 1) => r < h ? 40 / (PI * h ** 5) * (h - r) : 0;

const W = 300;
const H = 150;

document.querySelectorAll('canvas').forEach(c => {
    c.width = W * 3;
    c.height = H * 3;
    c.getContext('2d').scale(3, 3);
});

const PI = Math.PI;
const RADIUS = 5

class Particle {
    constructor(x, y, vx = 0, vy = 0, density = 0, pressure = 0) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.ax = 0;
        this.ay = 0;
        this.density = density;
        this.pressure = pressure;
        this.mass = 1;
    }

    update(dt) {
        this.vx += this.ax * dt;
        this.vy += this.ay * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
    }

    constrain(damping = 0.75) {
        let minx = this.x - RADIUS;
        let miny = this.y - RADIUS;
        let maxx = this.x + RADIUS;
        let maxy = this.y + RADIUS;

        if(minx < 0) {
            this.x = RADIUS;
            this.vx = - this.vx * damping;
        }
        if(miny < 0) {
            this.y = RADIUS;
            this.vy = - this.vy * damping;
        }
        if(maxx > W) {
            this.x = W - RADIUS;
            this.vx = - this.vx * damping;
        }
        if(maxy > H) {
            this.y = H - RADIUS;
            this.vy = - this.vy * damping;
        }
    }

    distanceSquared(p) {
        return (this.x - p.x)*(this.x - p.x) + (this.y - p.y)*(this.y - p.y)
    }

    distance(p) {
        return Math.sqrt(this.distanceSquared(p))
    }

    draw(ctx, color = '#2493dc') {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, RADIUS, 0, PI * 2);
        ctx.fill();
    }
}

function drawArrow(ctx, x1, y1, x2, y2, color = '#9b0000') {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const angle = Math.atan2(dy, dx);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    const head = 6;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(angle - PI / 6), y2 - head * Math.sin(angle - PI / 6));
    ctx.lineTo(x2 - head * Math.cos(angle + PI / 6), y2 - head * Math.sin(angle + PI / 6));
    ctx.closePath();
    ctx.fill();
}

function clearAndFrame(ctx) {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = '#999';
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, W - 1, H - 1);
}

(function initParticleBounce() {
    const canvas = document.getElementById("particlebounce");
    const ctx = canvas.getContext('2d');

    const gravInput = document.getElementById("particlebounceGravity");
    const dtInput = document.getElementById("particlebounceTimestep");

    const gravValue = document.getElementById("particlebounceGravityValue");
    const dtValue = document.getElementById("particlebounceTimestepValue");

    gravInput.addEventListener("input", function() {
       gravValue.textContent = this.value;
    });

    dtInput.addEventListener("input", function() {
        dtValue.textContent = this.value;
    })

    const p = new Particle(W / 2, 30, 0, 0);

    function step() {
        const g = parseFloat(gravInput.value);
        const dt = parseFloat(dtInput.value);
        p.ax = 0;
        p.ay = g;
        p.update(dt);
        p.constrain(1);

        clearAndFrame(ctx);
        p.draw(ctx);
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
})();

(function initParticlesUnaware() {
    const canvas = document.getElementById("particlesunaware");
    const ctx = canvas.getContext('2d');

    const countInput = document.getElementById("particlesunawareCount");
    const countValue = document.getElementById("particlesunawareValue")

    countInput.addEventListener("input", function() {
        countValue.textContent = this.value;
    });

    let particles = [];
    function spawn(n) {
        particles = [];
        for (let i = 0; i < n; i++) {
            const p = new Particle(
                W / 2 + (Math.random() - 0.5) * 30,
                30 + (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 10,
                0
            );
            particles.push(p);
        }
    }
    spawn(parseInt(countInput.value, 10));
    countInput.addEventListener('input', () => spawn(parseInt(countInput.value, 10)));

    function step() {
        clearAndFrame(ctx);
        const dt = 0.016;
        for (const p of particles) {
            p.ax = 0;
            p.ay = 250;
            p.update(dt);
            p.constrain(1);
            p.draw(ctx);
        }
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
})();

(function initDensityKerneless() {
    const canvas = document.getElementById("densitykerneless");
    const ctx = canvas.getContext('2d');

    const radiusInput = document.getElementById("densitykernelessRadius");
    const radiusValue = document.getElementById("densitykernelessValue");

    const radiusOutput = document.getElementById("densitykernelessOutput")

    radiusInput.addEventListener("input", function() {
        radiusValue.textContent = this.value;
    });

    const center = new Particle(W / 2, H / 2);
    const others = [];
    for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * PI * 2 + (i % 2) * 0.2;
        const dist = 18 + (i * 19) % 72;
        others.push(new Particle(center.x + Math.cos(angle) * dist, center.y + Math.sin(angle) * dist));
    }

    let count = 1;
    function render() {
        const h = parseFloat(radiusInput.value) + 2 * RADIUS;
        clearAndFrame(ctx);

        ctx.strokeStyle = 'rgba(31, 119, 180, 0.6)';
        ctx.fillStyle = 'rgba(31, 119, 180, 0.08)';
        ctx.beginPath();
        ctx.arc(center.x, center.y, h, 0, PI * 2);
        ctx.fill();
        ctx.stroke();

        count = 1;
        for (const p of others) {
            const inside = center.distance(p) <= h;
            if (inside) count++;
            p.draw(ctx, inside ? '#2ca02c' : '#aaa');
        }
        center.draw(ctx);
        radiusOutput.textContent = count;
    }

    radiusInput.addEventListener('input', function() {
        render();
        radiusValue.textContent = this.value;
    });

    render();
    radiusOutput.textContent = count;
})();

(function initDensityKernel() {
    const canvas = document.getElementById("densitykernel");
    const ctx = canvas.getContext('2d');

    const radiusInput = document.getElementById("densitykernelRadius");
    const radiusValue = document.getElementById("densitykernelRadiusValue");

    const particlesDistanceInput = document.getElementById("densitykernelDistance");
    const particlesDistanceValue = document.getElementById("densitykernelDistanceValue");

    const radiusOutput = document.getElementById("densitykernelOutput")

    const center = new Particle(W / 2, H / 2);
    const other = new Particle(W/2 + parseFloat(particlesDistanceInput.value), H/2);

    let density = 0;
    function render() {
        const h = parseFloat(radiusInput.value) + 2 * RADIUS;

        const otherDistance = parseFloat(particlesDistanceInput.value);
        other.x = W/2 + otherDistance;

        clearAndFrame(ctx);

        ctx.strokeStyle = 'rgba(31, 119, 180, 0.6)';
        ctx.fillStyle = 'rgba(31, 119, 180, 0.08)';
        ctx.beginPath();
        ctx.arc(center.x, center.y, h, 0, PI * 2);
        ctx.fill();
        ctx.stroke();

        let distance = center.distance(other)
        density = poly6(0, h) + poly6(distance, h)
        center.draw(ctx);
        other.draw(ctx, "#139803");
        radiusOutput.textContent = String(density * 1000);
    }

    radiusInput.addEventListener("input", function() {
        render();
        radiusValue.textContent = this.value
    });

    particlesDistanceInput.addEventListener("input", function() {
        render();
       particlesDistanceValue.textContent = this.value;
    });

    render();
    radiusOutput.textContent = String(density * 1000);
})();

(function initPoly6force() {
    const canvas = document.getElementById("poly6force");
    const ctx = canvas.getContext('2d');

    const densityInput = document.getElementById("poly6forceDensity");
    const densityValue = document.getElementById("poly6forceDensityValue");

    const distanceInput = document.getElementById("poly6forceDistance");
    const distanceValue = document.getElementById("poly6forceDistanceValue");

    const center = new Particle(W / 2, H / 2);
    const other = new Particle(W/2 + parseFloat(distanceInput.value), H/2);

    const stiffness = 10;

    function render() {
        const h = 20 + 2 * RADIUS;

        const otherDistance = parseFloat(distanceInput.value);
        other.x = W/2 + otherDistance;

        const idealDensity = parseFloat(densityInput.value)

        clearAndFrame(ctx);

        ctx.strokeStyle = 'rgba(31, 119, 180, 0.6)';
        ctx.fillStyle = 'rgba(31, 119, 180, 0.08)';
        ctx.beginPath();
        ctx.arc(center.x, center.y, h, 0, PI * 2);
        ctx.fill();
        ctx.stroke();

        let distance = center.distance(other)
        let densityCenter = poly6(0, h) + poly6(distance, h)
        let densityOther = densityCenter
        let pressureCenter = stiffness * (densityCenter - idealDensity)
        let pressureOther = stiffness * (densityOther - idealDensity)
        let forceCenter = densityCenter !== 0 ? - pressureCenter / densityCenter * poly6Grad(distance, h) : 0;
        let forceOther = densityOther !== 0 ? - pressureOther / densityOther * poly6Grad(distance, h) : 0;
        center.draw(ctx);
        other.draw(ctx, "#139803");

        const arrowScale = 100000;
        drawArrow(ctx, center.x, center.y, center.x - forceCenter * arrowScale, center.y, "#ff0016")
        drawArrow(ctx, other.x, other.y, other.x + forceOther * arrowScale, other.y, "#ff0016")
    }

    densityInput.addEventListener("input", function() {
       densityValue.textContent = this.value;
        render();
    });

    distanceInput.addEventListener("input", function() {
        distanceValue.textContent = this.value;
        render();
    });

    render();
})();

(function initSpikyforce() {
    const canvas = document.getElementById("spikyforce");
    const ctx = canvas.getContext('2d');

    const densityInput = document.getElementById("spikyforceDensity");
    const densityValue = document.getElementById("spikyforceDensityValue");

    const distanceInput = document.getElementById("spikyforceDistance");
    const distanceValue = document.getElementById("spikyforceDistanceValue");

    const centerParticle = new Particle(W/2, H/2);
    const otherParticle = new Particle(W/2 + parseFloat(distanceInput.value), H/2);
    const noiseParticles = [];
    noiseParticles.push(new Particle(W / 2 - 20, H/2 + 20));
    noiseParticles.push(new Particle(W / 2 - 30, H/2));
    noiseParticles.push(new Particle(W / 2 - 20, H/2 - 20));

    const stiffness = 10;

    function render() {
        const h = 20 + 2 * RADIUS;

        const otherDistance = parseFloat(distanceInput.value);
        otherParticle.x = W/2 + otherDistance;

        const idealDensity = parseFloat(densityInput.value);

        clearAndFrame(ctx);

        ctx.strokeStyle = 'rgba(31, 119, 180, 0.6)';
        ctx.fillStyle = 'rgba(31, 119, 180, 0.08)';
        ctx.beginPath();
        ctx.arc(centerParticle.x, centerParticle.y, h, 0, PI * 2);
        ctx.fill();
        ctx.stroke();

        centerParticle.density = poly6(0, h);
        for (let i = 0; i < 3; ++i) {
            centerParticle.density += poly6(centerParticle.distance(noiseParticles[i]), h);
        }
        otherParticle.density = poly6(0, h) + poly6(otherParticle.distance(centerParticle), h);

        centerParticle.pressure = stiffness * (centerParticle.density - idealDensity);
        otherParticle.pressure = stiffness * (otherParticle.density - idealDensity);

        let centerForce = 0, otherForce = 0;

        if(otherParticle.density !== 0) {
            centerForce = - centerParticle.pressure / otherParticle.density * spikyGrad(centerParticle.distance(otherParticle), h);
        }
        if(centerParticle.density !== 0) {
            otherForce = - otherParticle.pressure / centerParticle.density * spikyGrad(otherParticle.distance(centerParticle), h);
        }

        centerParticle.draw(ctx);
        otherParticle.draw(ctx);

        for (let i = 0; i < 3; ++i) {
            noiseParticles[i].draw(ctx, "#48ccd0");
        }

        const arrowScale = 50000;
        drawArrow(ctx, centerParticle.x, centerParticle.y, centerParticle.x - centerForce * arrowScale, centerParticle.y, "#ff0016")
        drawArrow(ctx, otherParticle.x, otherParticle.y, otherParticle.x + otherForce * arrowScale, otherParticle.y, "#ff0016")
    }

    densityInput.addEventListener("input", function() {
        densityValue.textContent = this.value;
        render();
    });

    distanceInput.addEventListener("input", function() {
        distanceValue.textContent = this.value;
        render();
    });

    render();
})();

(function initSpikysymmetry() {
    const canvas = document.getElementById("spikysymmetry");
    const ctx = canvas.getContext('2d');

    const densityInput = document.getElementById("spikysymmetryDensity");
    const densityValue = document.getElementById("spikysymmetryDensityValue");

    const distanceInput = document.getElementById("spikysymmetryDistance");
    const distanceValue = document.getElementById("spikysymmetryDistanceValue");

    const centerParticle = new Particle(W/2, H/2);
    const otherParticle = new Particle(W/2 + parseFloat(distanceInput.value), H/2);
    const noiseParticles = [];
    noiseParticles.push(new Particle(W / 2 - 20, H/2 + 20));
    noiseParticles.push(new Particle(W / 2 - 30, H/2));
    noiseParticles.push(new Particle(W / 2 - 20, H/2 - 20));

    const stiffness = 10;

    function render() {
        const h = 20 + 2 * RADIUS;

        const otherDistance = parseFloat(distanceInput.value);
        otherParticle.x = W/2 + otherDistance;

        const idealDensity = parseFloat(densityInput.value);

        clearAndFrame(ctx);

        ctx.strokeStyle = 'rgba(31, 119, 180, 0.6)';
        ctx.fillStyle = 'rgba(31, 119, 180, 0.08)';
        ctx.beginPath();
        ctx.arc(centerParticle.x, centerParticle.y, h, 0, PI * 2);
        ctx.fill();
        ctx.stroke();

        centerParticle.density = poly6(0, h);
        for (let i = 0; i < 3; ++i) {
            centerParticle.density += poly6(centerParticle.distance(noiseParticles[i]), h);
        }
        otherParticle.density = poly6(0, h) + poly6(otherParticle.distance(centerParticle), h);

        centerParticle.pressure = stiffness * (centerParticle.density - idealDensity);
        otherParticle.pressure = stiffness * (otherParticle.density - idealDensity);

        let centerForce = 0, otherForce = 0;

        if(otherParticle.density !== 0) {
            centerForce = - (centerParticle.pressure + otherParticle.pressure) / (2*otherParticle.density) * spikyGrad(centerParticle.distance(otherParticle), h);
        }
        if(centerParticle.density !== 0) {
            otherForce = - (centerParticle.pressure + otherParticle.pressure) / (2*centerParticle.density) * spikyGrad(otherParticle.distance(centerParticle), h);
        }

        centerParticle.draw(ctx);
        otherParticle.draw(ctx);

        for (let i = 0; i < 3; ++i) {
            noiseParticles[i].draw(ctx, "#48ccd0");
        }

        const arrowScale = 50000;
        drawArrow(ctx, centerParticle.x, centerParticle.y, centerParticle.x - centerForce * arrowScale, centerParticle.y, "#ff0016")
        drawArrow(ctx, otherParticle.x, otherParticle.y, otherParticle.x + otherForce * arrowScale, otherParticle.y, "#ff0016")
    }

    densityInput.addEventListener("input", function() {
        densityValue.textContent = this.value;
        render();
    });

    distanceInput.addEventListener("input", function() {
        distanceValue.textContent = this.value;
        render();
    });

    render();
})();

(function initViscousDemo() {
    const canvas = document.getElementById('viscousdemo');
    const ctx = canvas.getContext('2d');

    const viscInput = document.getElementById('viscousdemoViscosity');
    const viscValue = document.getElementById("viscousdemoViscosityValue");

    const h = 50;

    const initVelocity = 25
    let particles = [];
    function reset() {
        particles = [
            new Particle(W/2, H / 2, 0, 0),
            new Particle(RADIUS, H / 2 + 20, initVelocity, 0),
            new Particle(RADIUS, H / 2 - 20, initVelocity, 0)
        ];
    }

    reset();
    canvas.addEventListener('click', reset);

    function step() {
        const mu = parseFloat(viscInput.value);
        const dt = 0.016;

        for (const p of particles) {
            p.density = 0;
            for (const q of particles) {
                p.density += q.mass * poly6(p.distance(q), h);
            }
        }

        for (const p of particles) {
            let fvx = 0, fvy = 0;
            for (const q of particles) {
                if (p === q) continue;
                const r = p.distance(q);
                if (r < h) {
                    const lap = viscLap(r, h);
                    fvx += mu * q.mass * ((q.vx - p.vx) / q.density) * lap;
                    fvy += mu * q.mass * ((q.vy - p.vy) / q.density) * lap;
                }
            }
            p.ax = fvx / p.density;
            p.ay = fvy / p.density;
        }

        clearAndFrame(ctx);

        ctx.strokeStyle = 'rgba(31, 119, 180, 0.6)';
        ctx.fillStyle = 'rgba(31, 119, 180, 0.08)';
        ctx.beginPath();
        ctx.arc(particles[0].x, particles[0].y, h, 0, PI * 2);
        ctx.fill();
        ctx.stroke();

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.update(dt);
            p.constrain(1.0);
            drawArrow(ctx, p.x, p.y, p.x + p.vx * 1, p.y + p.vy * 1, '#d62728');
            p.draw(ctx);
        }
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    viscInput.addEventListener("input", function() {
        viscValue.textContent = this.value
    })
})();

function initFluid(canvasId, { gravityInput, gravityValue, mouse = false } = {}) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext('2d');

    const h = 25;              // smoothing radius
    const idealDensity = 0.01; // about one particle every 10x10 px
    const stiffness = 40000;
    const mu = 2;              // viscosity
    const dt = 0.004;
    const substeps = 4;
    const mouseRadius = 35;

    let particles = [];
    function reset() {
        particles = [];
        for (let i = 0; i < 150; i++) {
            // small jitter, so particles don't stay in perfect columns
            particles.push(new Particle(
                20 + (i % 15) * 10 + Math.random(),
                40 + Math.floor(i / 15) * 10 + Math.random()
            ));
        }
    }
    reset();

    const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };
    if (mouse) {
        canvas.style.touchAction = 'none';
        canvas.addEventListener('pointermove', e => {
            const rect = canvas.getBoundingClientRect();
            const x = (e.clientX - rect.left) * W / rect.width;
            const y = (e.clientY - rect.top) * H / rect.height;
            if (pointer.active) {
                pointer.vx = x - pointer.x;
                pointer.vy = y - pointer.y;
            }
            pointer.x = x;
            pointer.y = y;
            pointer.active = true;
        });
        canvas.addEventListener('pointerleave', () => pointer.active = false);
    } else {
        canvas.addEventListener('click', reset);
    }

    function computeDensities() {
        for (const p of particles) {
            p.density = 0;
            for (const q of particles) {
                p.density += q.mass * poly6(p.distance(q), h);
            }
            p.pressure = stiffness * (p.density - idealDensity);
        }
    }

    function computeAccelerations(gravity) {
        for (const p of particles) {
            let fx = 0, fy = 0;
            for (const q of particles) {
                if (p === q) continue;
                const r = p.distance(q);
                if (r >= h) continue;

                // unit vector from q to p (any direction if they overlap)
                const angle = Math.random() * PI * 2;
                const nx = r > 0 ? (p.x - q.x) / r : Math.cos(angle);
                const ny = r > 0 ? (p.y - q.y) / r : Math.sin(angle);

                const push = -q.mass * (p.pressure + q.pressure) / (2 * q.density) * spikyGrad(r, h);
                const visc = mu * q.mass / q.density * viscLap(r, h);

                fx += push * nx + visc * (q.vx - p.vx);
                fy += push * ny + visc * (q.vy - p.vy);
            }
            p.ax = fx / p.density;
            p.ay = fy / p.density + gravity;

            if (pointer.active) {
                const d = Math.hypot(p.x - pointer.x, p.y - pointer.y);
                if (d < mouseRadius) {
                    const falloff = 1 - d / mouseRadius;
                    // drag particles along with the mouse
                    p.ax += (pointer.vx * 60 - p.vx) * 15 * falloff;
                    p.ay += (pointer.vy * 60 - p.vy) * 15 * falloff;
                }
            }
        }
    }

    function step() {
        const gravity = gravityInput ? parseFloat(gravityInput.value) : 250;

        for (let s = 0; s < substeps; s++) {
            computeDensities();
            computeAccelerations(gravity);
            for (const p of particles) {
                p.update(dt);
                p.constrain(0.5);
            }
        }
        pointer.vx *= 0.8;
        pointer.vy *= 0.8;

        clearAndFrame(ctx);
        for (const p of particles) p.draw(ctx);
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);

    if (gravityInput) {
        gravityInput.addEventListener('input', () => gravityValue.textContent = gravityInput.value);
    }
}

initFluid('finaldemo', {
    gravityInput: document.getElementById('finaldemoGravity'),
    gravityValue: document.getElementById('finaldemoGravityValue')
});
initFluid('finaldemomouse', { mouse: true });

function plotKernel(canvasId, kernel, title, odd = false) {
    const canvas = document.getElementById(canvasId);
    const ctx = canvas.getContext("2d");

    const samples = 200;
    const halves = [-1, 1].map(side => {
        const points = [];
        for (let i = 0; i <= samples; i++) {
            const r = i / samples;
            points.push({ x: side * r, y: (odd ? side : 1) * kernel(r) });
        }
        return points;
    });
    const values = halves.flat().map(p => p.y);


    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);

    const left = 36, right = W - 12, top = 24, bottom = H - 22;
    const toX = x => left + (x + 1) / 2 * (right - left);
    const toY = v => bottom - (v - min) / (max - min) * (bottom - top);

    clearAndFrame(ctx);

    ctx.strokeStyle = '#999';
    ctx.beginPath();
    ctx.moveTo(left, top);
    ctx.lineTo(left, bottom);
    ctx.moveTo(left, toY(0));
    ctx.lineTo(right, toY(0));
    ctx.stroke();

    ctx.strokeStyle = '#1673b1';
    ctx.lineWidth = 2;
    for (const points of halves) {
        ctx.beginPath();
        points.forEach((p, i) => {
            if (i === 0) ctx.moveTo(toX(p.x), toY(p.y));
            else ctx.lineTo(toX(p.x), toY(p.y));
        });
        ctx.stroke();
    }

    ctx.fillStyle = '#333';
    ctx.font = '9px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('r', right, H - 9);
    ctx.fillText('0', left - 4, toY(0) + 3);
    if (max > 0) ctx.fillText(max.toFixed(2), left - 4, toY(max) + 3);
    if (min < 0) ctx.fillText(min.toFixed(2), left - 4, toY(min) + 3);
    ctx.textAlign = 'center';
    ctx.fillText('0', left, H - 9);
    ctx.fillText('h', toX(1), H - 9);
}

plotKernel('poly6plot', r => poly6(r), 'poly6 (h = 1)');
plotKernel('poly6gradplot', r => poly6Grad(r), 'poly6 gradient (h = 1)', true);
plotKernel('spikygradplot', r => spikyGrad(r), 'spiky gradient (h = 1)', true);
plotKernel('visclapplot', r => viscLap(r), 'viscosity laplacian (h = 1)');