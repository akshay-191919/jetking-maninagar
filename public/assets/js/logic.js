(function() {
    "use strict";
    var root = document.documentElement;
    root.classList.add("js");
    window.dataLayer = window.dataLayer || [];
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var hasIO = "IntersectionObserver" in window;
    var form = document.getElementById("enquire");

    /* ---------- CTA tracking ---------- */
    document.addEventListener("click", function(e) {
        var a = e.target.closest("[data-cta]");
        if (a) window.dataLayer.push({ event: "lp_cta_click", cta_location: a.getAttribute("data-cta"), centre: "Maninagar" });
    });

    /* ---------- Jump to the form, optionally with a programme selected ---------- */
    var selectedCourse = "";
    function goToForm(course) {
        selectedCourse = course || "";
        form.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        form.classList.add("pulse");
        setTimeout(function() {
            form.classList.remove("pulse");
            if (!form.classList.contains("is-done")) {
                var first = form.elements.first_name.value ? form.elements.mobile : form.elements.first_name;
                try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); }
            }
        }, 650);
    }
    document.addEventListener("click", function(e) {
        var a = e.target.closest('a[href="#enquire"]');
        if (!a) return;
        e.preventDefault();
        goToForm(a.getAttribute("data-course"));
    });

    /* ---------- Form ---------- */
    var mobile = form.elements.mobile;
    mobile.addEventListener("input", function() {
        var d = mobile.value.replace(/\D/g, "");
        if (d.length > 10 && d.indexOf("91") === 0) d = d.slice(2);
        mobile.value = d;
    });
    Array.prototype.forEach.call(form.querySelectorAll("input,select"), function(el) {
        el.addEventListener(el.tagName === "SELECT" ? "change" : "input", function() {
            var f = el.closest(".field");
            if (f) f.classList.remove("err");
        });
    });
    var submitting = false;
    var succeeded = false;
    var submitButton = form.querySelector('button[type="submit"]');
    var originalButton = submitButton.innerHTML;
    var statusMessage = form.querySelector(".form-status-message");

    function showStatus(message, error) {
        statusMessage.textContent = message;
        statusMessage.classList.toggle("is-error", !!error);
        statusMessage.hidden = !message;
    }

    form.addEventListener("submit", async function(e) {

        e.preventDefault();
        if (submitting || succeeded) return;
        showStatus("", false);

        var fields = form.elements;
        var namePattern = /^[\p{L}\p{M} .'’‐-]+$/u;
        function validName(value, min) {
            return value.length >= min && value.length <= 150 &&
                namePattern.test(value) && /\p{L}/u.test(value);
        }
        fields.first_name.value = fields.first_name.value.trim();
        fields.last_name.value = fields.last_name.value.trim();
        fields.email.value = fields.email.value.trim();
        var checks = [
            [fields.first_name, validName(fields.first_name.value, 2), "Enter a first name with at least two characters."],
            [fields.last_name, !fields.last_name.value || validName(fields.last_name.value, 1), "Check your last name."],
            [mobile, /^[6-9]\d{9}$/.test(mobile.value), "Enter a 10-digit Indian mobile number starting with 6 to 9."],
            [fields.email, fields.email.validity.valid && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(fields.email.value), "Enter a valid email address."]
        ];
        var firstBad = null;
        checks.forEach(function(c) {
            c[0].closest(".field").classList.toggle("err", !c[1]);
            if (!c[1] && !firstBad) firstBad = c;
        });
        if (firstBad) {
            showStatus(firstBad[2], true);
            firstBad[0].focus();
            return;
        }

        var data = new FormData(form);

        if (selectedCourse) data.set("course", selectedCourse);

        // Capture UTM parameters directly from URL
        var params = new URLSearchParams(window.location.search);

        [
            "utm_source",
            "utm_medium",
            "utm_campaign",
            "utm_content",
            "utm_term",
            "gclid",
            "fbclid"
        ].forEach(function(key) {
            var value = params.get(key);

            if (value !== null && value.trim() !== "") {
                data.set(key, value.trim());
            }
        });

        submitting = true;
        submitButton.disabled = true;
        submitButton.textContent = "Submitting...";
        form.setAttribute("aria-busy", "true");

        try {
            var response = await fetch(form.getAttribute("action"), {
                method: "POST",
                body: data,
                headers: { "Accept": "application/json" },
                credentials: "same-origin"
            });
            var result = await response.json();
            if (!response.ok || result.success !== true) {
                throw new Error(result.message || "Unable to submit your enquiry. Please try again.");
            }

            succeeded = true;

            try {
                showStatus("Enquiry submitted successfully. Redirecting...", false);

                window.dataLayer.push({
                    event: "lp_lead",
                    centre: "Maninagar",
                    course: selectedCourse
                });
            } finally {
                window.location.assign("/thank-you");
            }
        } catch (error) {
            if (!succeeded) {
                showStatus(error instanceof SyntaxError ?
                    "Unexpected server response. Please contact admissions." :
                    (error.message || "Unable to submit. Please contact admissions."), true);
            }
        } finally {
            submitting = false;
            form.removeAttribute("aria-busy");
            if (!succeeded) {
                submitButton.disabled = false;
                submitButton.innerHTML = originalButton;
            }
        }
    });

    /* ---------- Pipe lists: no divider at the start of a wrapped line ---------- */
    function fixPipes() {
        Array.prototype.forEach.call(document.querySelectorAll(".pipes"), function(p) {
            var prev = null;
            Array.prototype.forEach.call(p.children, function(s) {
                s.classList.remove("ls");
                if (prev && s.offsetTop > prev.offsetTop + 4) s.classList.add("ls");
                prev = s;
            });
        });
    }
    var pipeT;
    window.addEventListener("resize", function() {
        clearTimeout(pipeT);
        pipeT = setTimeout(fixPipes, 120);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fixPipes);
    fixPipes();

    /* ---------- Count-up numbers ---------- */
    function fmt(n) { return n >= 1000 ? n.toLocaleString("en-IN") : String(n); }

    function countUp(el) {
        var end = +el.getAttribute("data-count"),
            suf = el.getAttribute("data-suffix") || "",
            t0 = null,
            dur = 1400;
        var dec = +(el.getAttribute("data-dec") || 0);

        function step(t) {
            if (done) return;
            if (!t0) t0 = t;
            var k = Math.min(1, (t - t0) / dur),
                e = 1 - Math.pow(1 - k, 3);
            el.textContent = (dec ? (end * e).toFixed(dec) : fmt(Math.round(end * e))) + suf;
            if (k < 1 && !done) requestAnimationFrame(step);
        }
        var done = false,
            finalText = el.textContent;
        requestAnimationFrame(step);
        // background tabs pause animation frames: always land on the real figure
        setTimeout(function() {
            done = true;
            el.textContent = finalText;
        }, dur + 400);
    }
    var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));
    if (hasIO && !reduce) {
        var cio = new IntersectionObserver(function(entries) {
            entries.forEach(function(en) {
                if (en.isIntersecting) {
                    countUp(en.target);
                    cio.unobserve(en.target);
                }
            });
        }, { threshold: 0.6 });
        counters.forEach(function(c) { cio.observe(c); });
    }

    /* ---------- Scroll reveal ---------- */
    var rvSel = ".sec-head,.fear-card,.shift-col,.fear-turn,.side,.legacy,.pcol,.certs-strip,.vs-stage,.vs-row,.vs-proof,.about-title,.awards li,.tile,.mentor,.alum,.path li,.story,.final-cta,.final-card";
    var rvEls = Array.prototype.slice.call(document.querySelectorAll(rvSel));
    if (hasIO && !reduce) {
        rvEls.forEach(function(el) { el.classList.add("rv"); });
        var rio = new IntersectionObserver(function(entries) {
            entries.forEach(function(en) {
                if (en.isIntersecting) {
                    var sibs = Array.prototype.indexOf.call(en.target.parentNode.children, en.target);
                    en.target.style.transitionDelay = Math.min(sibs, 4) * 70 + "ms";
                    en.target.classList.add("in");
                    rio.unobserve(en.target);
                }
            });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
        rvEls.forEach(function(el) { rio.observe(el); });
    }

    /* ---------- Training-to-placement line fills on scroll ---------- */
    var path = document.querySelector(".path");
    if (path) {
        var steps = Array.prototype.slice.call(path.children);
        var ticking = false;

        function updatePath() {
            ticking = false;
            var r = path.getBoundingClientRect(),
                vh = window.innerHeight;
            var p = Math.max(0, Math.min(1, (vh * 0.75 - r.top) / (r.height + vh * 0.25)));
            if (reduce) p = r.top < vh ? 1 : 0;
            path.style.setProperty("--p", p.toFixed(3));
            var lit = Math.round(p * steps.length);
            steps.forEach(function(s, i) { s.classList.toggle("lit", i < lit); });
        }
        window.addEventListener("scroll", function() {
            if (!ticking) {
                ticking = true;
                requestAnimationFrame(updatePath);
            }
        }, { passive: true });
        window.addEventListener("resize", updatePath);
        updatePath();
    }

    /* ---------- Stories: arrows + dots when they scroll ---------- */
    var stories = document.querySelector(".stories");
    if (stories) {
        var sec = stories.closest(".wrap");
        var dots = Array.prototype.slice.call(document.querySelectorAll(".story-dots i"));
        var cards = Array.prototype.slice.call(stories.children);

        function syncStories() {
            sec.classList.toggle("has-scroll", stories.scrollWidth > stories.clientWidth + 4);
            var w = cards[0].getBoundingClientRect().width + 14;
            var idx = Math.round(stories.scrollLeft / w);
            if (stories.scrollLeft + stories.clientWidth >= stories.scrollWidth - 4) idx = cards.length - 1;
            dots.forEach(function(d, i) { d.classList.toggle("on", i === idx); });
        }
        stories.addEventListener("scroll", function() { requestAnimationFrame(syncStories); }, { passive: true });
        window.addEventListener("resize", syncStories);
        Array.prototype.forEach.call(document.querySelectorAll(".nav-btn"), function(b) {
            b.addEventListener("click", function() {
                var w = cards[0].getBoundingClientRect().width + 14;
                stories.scrollBy({ left: w * +b.getAttribute("data-dir"), behavior: reduce ? "auto" : "smooth" });
            });
        });
        syncStories();
    }

    /* ---------- Recruiter logos: seamless loop ---------- */
    var mq = document.querySelector(".marquee");
    if (mq && !reduce) {
        var ul = mq.querySelector(".logos");
        Array.prototype.slice.call(ul.children).forEach(function(li) {
            var c = li.cloneNode(true);
            c.setAttribute("aria-hidden", "true");
            var img = c.querySelector("img");
            if (img) img.alt = "";
            ul.appendChild(c);
        });
        mq.classList.add("run");
    }

    /* ---------- Stories: show 4 lines, "Read more" opens the full quote ---------- */
    Array.prototype.slice.call(document.querySelectorAll(".story")).forEach(function(st) {
        var q = st.querySelector("blockquote"),
            b = st.querySelector(".story-more");
        if (!q || !b) return;
        if (q.scrollHeight <= q.clientHeight + 2) { b.hidden = true; return; }
        b.addEventListener("click", function() {
            var open = st.classList.toggle("open");
            b.setAttribute("aria-expanded", open ? "true" : "false");
            b.textContent = open ? "Show less" : "Read more";
        });
    });

    /* ---------- Online vs centre: drag the line to compare the two photos ---------- */
    var stage = document.querySelector(".vs-stage");
    if (stage) {
        var range = stage.querySelector(".vs-range");
        var touched = false;

        function setSplit(v) { stage.style.setProperty("--x", v + "%"); }
        range.addEventListener("input", function() {
            touched = true;
            setSplit(range.value);
        });
        setSplit(range.value);
        // a small nudge the first time it is seen, so people know they can drag it
        if (hasIO && !reduce) {
            var vio = new IntersectionObserver(function(entries) {
                if (!entries[0].isIntersecting) return;
                vio.disconnect();
                var t0 = null;

                function nudge(t) {
                    if (touched) return;
                    if (!t0) t0 = t;
                    var k = Math.min(1, (t - t0) / 2200);
                    setSplit((50 + Math.sin(k * Math.PI * 2) * 16 * (1 - k * 0.35)).toFixed(2));
                    if (k < 1) requestAnimationFrame(nudge);
                    else setSplit(50);
                }
                setTimeout(function() { requestAnimationFrame(nudge); }, 700);
            }, { threshold: 0.55 });
            vio.observe(stage);
        }
    }

    /* ---------- Hide the mobile bar while the form is on screen ---------- */
    if (hasIO) {
        new IntersectionObserver(function(entries) {
            document.body.classList.toggle("form-in-view", entries[0].isIntersecting);
        }, { threshold: 0.25 }).observe(form);
    }
})();