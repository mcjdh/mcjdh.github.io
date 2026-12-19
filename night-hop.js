(() => {
    const game = document.getElementById("night-hop");
    const hop = document.getElementById("hop");
    const pause = document.getElementById("pause");
    const field = game.querySelector(".field");
    const cat = document.getElementById("cat");
    const face = document.getElementById("face");
    const paws = document.getElementById("paws");
    const stump = document.getElementById("stump");
    const grass = game.querySelector(".grass");
    const hint = document.getElementById("hint");
    const scoreLabel = document.getElementById("score");
    const bestLabel = document.getElementById("best");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const jumpDuration = .86; // seconds
    const jumpBuffer = .08;
    let mode = "ready";
    let frame, lastTime;
    let score = 0, best = 0;
    let x, rows, distance, jumpTime;
    let jumpQueued = false;

    function setMode(next) {
        if (next === mode) return;
        cancelAnimationFrame(frame);
        jumpQueued = false;
        mode = next;
        pause.disabled = mode === "over";
        pause.textContent = mode === "paused" ? "resume" : "pause";
        if (mode === "running") {
            hint.textContent = "tap or press space to jump";
            game.scrollIntoView({ block: "nearest" });
            lastTime = performance.now();
            frame = requestAnimationFrame(tick);
        } else if (mode === "paused") {
            hint.textContent = "paused · tap or space to resume";
        } else if (mode === "over") {
            face.textContent = "(=x.x=)";
            paws.textContent = '(")_(")';
            hint.textContent = "game over · score " + score + " · tap or space to retry";
        }
    }

    function placeStump(start, height) {
        x = start;
        rows = height;
        stump.textContent = height === 3 ? " __\n| :|\n|: |" : " __\n|: |";
    }

    function draw(height) {
        stump.style.transform = `translateX(${x}%)`;
        cat.style.transform = `translateY(${-height}em)`;
        if (!reducedMotion.matches) {
            grass.style.transform = `translateX(${-(distance % 100) / 3}%)`;
        }
        const stride = Math.floor(distance / 6) % 2 ? '(")___)' : '(___(")';
        const feet = height > 0 ? " /   \\ " : stride;
        if (paws.textContent !== feet) paws.textContent = feet;
    }

    function startRound() {
        score = 0;
        distance = 0;
        jumpTime = jumpDuration;
        scoreLabel.textContent = "00";
        face.textContent = "(=^.^=)";
        placeStump(76, 2);
        draw(0);
        setMode("running");
    }

    function tick(now) {
        // Cap long frames so a stall cannot carry a stump past the entire cat.
        const dt = Math.max(0, Math.min((now - lastTime) / 1000, .05));
        lastTime = now;

        // Horizontal distances are percentages of the track. Heights are text rows.
        const step = Math.min(48 + score * 2, 84) * dt;
        const previousX = x;
        x -= step;
        distance += step;
        jumpTime = Math.min(jumpDuration, jumpTime + dt);
        const t = jumpTime / jumpDuration;
        const height = 4.6 * 4 * t * (1 - t);

        // The cat spans 8–22% and the stump is 8% wide. Allow a little edge overlap.
        const hit = x < 19 && x > 3 && height < rows - .25;
        if (previousX > 3 && x <= 3) {
            score++;
            best = Math.max(score, best);
            scoreLabel.textContent = String(score).padStart(2, "0");
            bestLabel.textContent = String(best).padStart(2, "0");
        }
        if (x < -8) {
            const tall = score >= 4 && Math.random() < .4;
            placeStump(100 + Math.random() * 25, tall ? 3 : 2);
        }

        draw(height);
        if (hit) {
            setMode("over");
            return;
        }
        if (jumpQueued && jumpTime === jumpDuration) {
            jumpTime = 0;
            jumpQueued = false;
        }
        frame = requestAnimationFrame(tick);
    }

    function activate() {
        // Some browsers don't focus a button when it's tapped or clicked.
        if (document.activeElement !== hop) hop.focus({ preventScroll: true });
        if (mode === "paused") {
            setMode("running");
        } else if (mode !== "running") {
            startRound();
        } else if (jumpTime === jumpDuration) {
            jumpTime = 0;
        } else if (jumpDuration - jumpTime <= jumpBuffer) {
            jumpQueued = true;
        }
    }

    function autoPause() {
        if (mode === "running") setMode("paused");
    }

    // Three copies let the ground loop without leaving a gap.
    grass.textContent = grass.textContent.repeat(3);

    // Native clicks cover taps and assistive technology. Only the focused play
    // button handles jump keys, once per press instead of again on key release.
    hop.addEventListener("click", activate);
    hop.addEventListener("keydown", event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.isComposing) return;
        if (event.key === " " || event.key === "ArrowUp" || event.key === "Enter") {
            event.preventDefault();
            if (!event.repeat) activate();
        }
    });
    pause.addEventListener("click", () => {
        if (mode === "paused") {
            activate();
        } else {
            pause.focus({ preventScroll: true });
            autoPause();
        }
    });
    game.addEventListener("keydown", event => {
        if (event.key === "Escape") autoPause();
    });

    game.addEventListener("focusout", event => {
        if (event.relatedTarget && !game.contains(event.relatedTarget)) autoPause();
    });
    document.addEventListener("pointerdown", event => {
        if (!game.contains(event.target)) autoPause();
    }, { passive: true });
    window.addEventListener("blur", autoPause);
    window.addEventListener("pagehide", autoPause);
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) autoPause();
    });

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(entries => {
            if (entries[entries.length - 1].isIntersecting) return;
            autoPause();
            // Let Space scroll the page again once the game has left the screen.
            if (game.contains(document.activeElement)) document.activeElement.blur();
        });
        observer.observe(field);
    }
    game.hidden = false;
})();
