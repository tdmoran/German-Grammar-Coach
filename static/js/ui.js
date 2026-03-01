const UI = (() => {
    const $ = (sel) => document.querySelector(sel);

    function showApp() {
        $("#app").hidden = false;
    }

    function showBrowserWarning() {
        $("#browser-warning").hidden = false;
    }

    function setMicRecording(active) {
        const btn = $("#mic-btn");
        const status = $("#mic-status");
        if (active) {
            btn.classList.add("recording");
            status.textContent = "Listening... click to stop";
        } else {
            btn.classList.remove("recording");
            status.textContent = "Click to start";
        }
    }

    function setMicStatus(text) {
        $("#mic-status").textContent = text;
    }

    function showTranscript(finalText, interimText) {
        const section = $("#transcript-section");
        const el = $("#transcript");
        section.hidden = false;
        el.innerHTML = escapeHtml(finalText) +
            (interimText ? `<span class="interim">${escapeHtml(interimText)}</span>` : "");
    }

    function showHighlightedTranscript(text, errors) {
        const section = $("#transcript-section");
        const el = $("#transcript");
        section.hidden = false;

        // Sort errors by offset descending so splicing doesn't shift positions
        const sorted = [...errors].sort((a, b) => b.offset - a.offset);
        let html = escapeHtml(text);
        const escaped = escapeHtml(text);

        // We need to map character offsets in the original text to the escaped HTML.
        // Since escapeHtml can change lengths, build a char-index-to-escaped-index map.
        const charMap = buildCharMap(text, escaped);

        let result = escaped;
        for (const err of sorted) {
            const start = charMap[err.offset];
            const end = charMap[err.offset + err.length];
            if (start === undefined || end === undefined) continue;

            const before = result.substring(0, start);
            const mid = result.substring(start, end);
            const after = result.substring(end);
            result = before +
                `<span class="error-highlight" title="${escapeAttr(err.message)}">${mid}</span>` +
                after;
        }
        el.innerHTML = result;
    }

    function buildCharMap(original, escaped) {
        const map = {};
        let ei = 0;
        for (let oi = 0; oi <= original.length; oi++) {
            map[oi] = ei;
            if (oi < original.length) {
                const ch = original[oi];
                const esc = escapeHtml(ch);
                ei += esc.length;
            }
        }
        return map;
    }

    function showNoErrors() {
        const section = $("#results-section");
        section.hidden = false;
        $("#no-errors").hidden = false;
        $("#errors-heading").hidden = true;
        $("#error-cards").innerHTML = "";
    }

    function showErrorCards(errors) {
        const section = $("#results-section");
        section.hidden = false;
        $("#no-errors").hidden = true;
        $("#errors-heading").hidden = false;

        const container = $("#error-cards");
        container.innerHTML = "";

        errors.forEach((err, i) => {
            const card = document.createElement("div");
            card.className = "error-card";
            card.id = `error-card-${i}`;

            const replacementHtml = err.replacements.length
                ? err.replacements.map((r) => `<span class="correct">${escapeHtml(r)}</span>`).join(", ")
                : "<em>no suggestion</em>";

            card.innerHTML = `
                <div class="error-context">
                    <span class="wrong">${escapeHtml(err.errorText)}</span>
                    &rarr; ${replacementHtml}
                </div>
                <div class="lt-message">${escapeHtml(err.message)}</div>
                <div class="claude-explanation loading" id="claude-${i}">
                    Loading detailed explanation...
                </div>
            `;
            container.appendChild(card);
        });
    }

    function setClaudeExplanation(index, data) {
        const el = $(`#claude-${index}`);
        if (!el) return;
        el.classList.remove("loading");
        el.innerHTML = `
            <div class="rule-name">${escapeHtml(data.rule)}</div>
            <div class="explanation-text">${escapeHtml(data.explanation)}</div>
            <div class="tip">${escapeHtml(data.tip)}</div>
        `;
    }

    function setClaudeError(index) {
        const el = $(`#claude-${index}`);
        if (!el) return;
        el.classList.remove("loading");
        el.innerHTML = "";
    }

    function clearClaudeLoading() {
        document.querySelectorAll(".claude-explanation.loading").forEach((el) => {
            el.classList.remove("loading");
            el.innerHTML = "";
        });
    }

    function resetResults() {
        $("#results-section").hidden = true;
        $("#no-errors").hidden = true;
        $("#errors-heading").hidden = true;
        $("#error-cards").innerHTML = "";
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function escapeAttr(str) {
        return escapeHtml(str).replace(/'/g, "&#39;");
    }

    return {
        showApp,
        showBrowserWarning,
        setMicRecording,
        setMicStatus,
        showTranscript,
        showHighlightedTranscript,
        showNoErrors,
        showErrorCards,
        setClaudeExplanation,
        setClaudeError,
        clearClaudeLoading,
        resetResults,
    };
})();
