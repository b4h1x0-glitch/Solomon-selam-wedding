(function () {
    "use strict";

    /* ---------- Scroll reveal animations ---------- */
    const revealEls = document.querySelectorAll("[data-reveal]");
    if ("IntersectionObserver" in window && revealEls.length) {
        const observer = new IntersectionObserver(
            (entries, obs) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("is-visible");
                        obs.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.15 }
        );
        revealEls.forEach((el) => observer.observe(el));
    } else {
        revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    /* ---------- Wedding countdown / "married since" ---------- */
    (function initCountdown() {
        const section = document.querySelector(".countdown-section");
        const elDays = document.getElementById("cd-days");
        const elHours = document.getElementById("cd-hours");
        const elMinutes = document.getElementById("cd-minutes");
        const elSeconds = document.getElementById("cd-seconds");
        const elLabel = document.getElementById("countdown-label");
        const elSublabel = document.getElementById("countdown-sublabel");
        if (!section || !elDays || !elHours || !elMinutes || !elSeconds) return;

        // Ceremony start: 25 June 2026, 14:00 Addis Ababa time (UTC+3).
        const target = new Date("2026-06-25T14:00:00+03:00");
        const pad = (n) => String(n).padStart(2, "0");

        function tick() {
            const now = new Date();
            const married = now >= target;
            let ms = Math.abs(target - now);

            const days = Math.floor(ms / 86400000);
            ms -= days * 86400000;
            const hours = Math.floor(ms / 3600000);
            ms -= hours * 3600000;
            const minutes = Math.floor(ms / 60000);
            ms -= minutes * 60000;
            const seconds = Math.floor(ms / 1000);

            elDays.textContent = String(days);
            elHours.textContent = pad(hours);
            elMinutes.textContent = pad(minutes);
            elSeconds.textContent = pad(seconds);

            if (married && !section.classList.contains("is-married")) {
                section.classList.add("is-married");
                if (elLabel) elLabel.textContent = "Married Since";
                if (elSublabel) {
                    elSublabel.textContent =
                        "Solomon & Selam · united 25 June 2026, Addis Ababa";
                }
            }
        }

        tick();
        setInterval(tick, 1000);
    })();

    /* ---------- RSVP form ---------- */
    const form = document.getElementById("rsvp-form");
    if (!form) return;

    const STORAGE_KEY = "ss_rsvps";
    // Web3Forms public access key — routes each RSVP to the planners' inbox.
    const WEB3FORMS_KEY = "363ec1a6-8331-4a37-a3ed-5cf9a539999a";
    const fields = {
        name: form.querySelector("#name"),
        email: form.querySelector("#email"),
        amount: form.querySelector("#amount"),
    };

    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function setError(name, message) {
        const input = fields[name];
        const errorEl = form.querySelector('[data-error-for="' + name + '"]');
        if (input) input.classList.toggle("has-error", Boolean(message));
        if (errorEl) errorEl.textContent = message || "";
    }

    function validate() {
        let valid = true;

        const name = fields.name.value.trim();
        if (name.length < 2) {
            setError("name", "Please enter your full name.");
            valid = false;
        } else {
            setError("name", "");
        }

        const email = fields.email.value.trim();
        if (!emailRe.test(email)) {
            setError("email", "Please enter a valid email address.");
            valid = false;
        } else {
            setError("email", "");
        }

        const amountRaw = fields.amount.value.trim();
        if (amountRaw !== "" && (isNaN(Number(amountRaw)) || Number(amountRaw) < 0)) {
            setError("amount", "Enter a valid non-negative amount.");
            valid = false;
        } else {
            setError("amount", "");
        }

        return valid;
    }

    // Live-clear errors as the guest types.
    Object.keys(fields).forEach((key) => {
        fields[key].addEventListener("input", () => setError(key, ""));
    });

    function saveRsvp(record) {
        let all = [];
        try {
            all = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
        } catch (e) {
            all = [];
        }
        all.push(record);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    }

    function generateCode() {
        const n = Math.floor(1000 + Math.random() * 9000);
        return "SS-" + n;
    }

    // Email each RSVP to the planners via Web3Forms. Returns true on success.
    // Uses FormData (a "simple" request) so there is no CORS preflight.
    async function emailRsvp(record) {
        const guests = record.plusOne === "1" ? 2 : 1;
        const fd = new FormData();
        fd.append("access_key", WEB3FORMS_KEY);
        fd.append("subject", "New Wedding RSVP — " + record.name);
        fd.append("from_name", "Solomon & Selam RSVP");
        fd.append("replyto", record.email);
        fd.append("Guest Name", record.name);
        fd.append("Guest Email", record.email);
        fd.append("Attending", "Yes");
        fd.append("Total Guests", String(guests));
        fd.append("Plus One", record.plusOne === "1" ? "Yes (+1)" : "No");
        fd.append("Contribution (ETB)", record.amount ? record.amount : "—");
        fd.append("Blessing", record.blessing || "—");
        fd.append("Pass Code", record.code);
        fd.append("Submitted At", record.submittedAt);
        try {
            const res = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: fd,
            });
            const data = await res.json();
            return Boolean(data && data.success);
        } catch (err) {
            return false;
        }
    }

    /* ---------- Confirmation modal ---------- */
    const modal = document.getElementById("confirmation-modal");
    const modalClose = document.getElementById("modal-close");
    const modalDone = document.getElementById("modal-done");

    function openModal(record, sent) {
        document.getElementById("gen-code").textContent = "CODE: " + record.code;
        document.getElementById("gen-name").textContent = record.name;
        const guests = record.plusOne === "1" ? "2 guests" : "1 guest";
        document.getElementById("gen-meta").textContent =
            "Adwa Victory Memorial Hall // 25.06.2026 // " + guests;

        const note = document.getElementById("gen-note");
        if (record.amount && Number(record.amount) > 0) {
            note.textContent =
                "Thank you for your generous gift of " +
                Number(record.amount).toLocaleString() +
                " ETB to the Union Celebration Fund.";
        } else {
            note.textContent = "We can't wait to celebrate with you.";
        }

        const status = document.getElementById("gen-status");
        if (status) {
            if (sent) {
                status.textContent = "Your RSVP has been sent to the couple.";
                status.classList.remove("is-error");
            } else {
                status.textContent =
                    "Pass saved. We couldn't confirm delivery — please check your connection or contact the couple.";
                status.classList.add("is-error");
            }
        }

        modal.hidden = false;
        document.body.classList.add("modal-open");
    }

    function closeModal() {
        modal.hidden = true;
        document.body.classList.remove("modal-open");
    }

    if (modalClose) modalClose.addEventListener("click", closeModal);
    if (modalDone) modalDone.addEventListener("click", closeModal);
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeModal();
        });
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && modal && !modal.hidden) closeModal();
    });

    const submitBtn = form.querySelector(".submit-form-btn");

    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (!validate()) {
            const firstError = form.querySelector(".has-error");
            if (firstError) firstError.focus();
            return;
        }

        const record = {
            name: fields.name.value.trim(),
            email: fields.email.value.trim(),
            plusOne: form.querySelector("#plus-one").value,
            blessing: form.querySelector("#blessing").value.trim(),
            amount: fields.amount.value.trim(),
            code: generateCode(),
            submittedAt: new Date().toISOString(),
        };

        // Always keep a local backup copy.
        saveRsvp(record);

        const originalLabel = submitBtn ? submitBtn.textContent : "";
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "Sending…";
        }

        const sent = await emailRsvp(record);

        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }

        openModal(record, sent);
        form.reset();
    });
})();
