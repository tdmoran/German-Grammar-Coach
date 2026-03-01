(() => {
    if (!SpeechManager.isSupported()) {
        UI.showBrowserWarning();
        return;
    }

    UI.showApp();

    let isRecording = false;
    let speech = null;

    const micBtn = document.getElementById("mic-btn");

    micBtn.addEventListener("click", () => {
        if (isRecording) {
            stopRecording();
        } else {
            startRecording();
        }
    });

    function startRecording() {
        UI.resetResults();
        UI.setMicRecording(true);
        isRecording = true;

        speech = SpeechManager.create({
            onResult(finalText, interimText) {
                UI.showTranscript(finalText, interimText);
            },
            onError(error) {
                UI.setMicStatus(`Error: ${error}`);
                isRecording = false;
                UI.setMicRecording(false);
            },
            onEnd(finalText) {
                isRecording = false;
                UI.setMicRecording(false);
                if (finalText.trim()) {
                    UI.setMicStatus("Checking grammar...");
                    processTranscript(finalText.trim());
                } else {
                    UI.setMicStatus("No speech detected. Try again.");
                }
            },
        });

        speech.start();
    }

    function stopRecording() {
        if (speech) {
            speech.stop();
        }
    }

    async function processTranscript(text) {
        try {
            const errors = await LanguageToolClient.check(text);

            if (errors.length === 0) {
                UI.showNoErrors();
                UI.setMicStatus("Click to start");
                return;
            }

            UI.showHighlightedTranscript(text, errors);
            UI.showErrorCards(errors);
            UI.setMicStatus("Click to start");

            // Fetch Claude explanations asynchronously
            fetchClaudeExplanations(text, errors);
        } catch (err) {
            console.error("LanguageTool error:", err);
            UI.setMicStatus("Grammar check failed. Try again.");
        }
    }

    async function fetchClaudeExplanations(sentence, errors) {
        const payload = {
            sentence,
            errors: errors.map((e) => ({
                context: e.errorText,
                message: e.message,
                rule: e.rule,
                replacements: e.replacements,
            })),
        };

        try {
            const response = await fetch("/api/explain", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const data = await response.json();
            const explanations = data.explanations || [];

            explanations.forEach((exp) => {
                const idx = exp.error_index - 1; // convert 1-based to 0-based
                UI.setClaudeExplanation(idx, exp);
            });

            // Clear any remaining loading indicators
            UI.clearClaudeLoading();
        } catch (err) {
            console.error("Claude API error:", err);
            UI.clearClaudeLoading();
        }
    }
})();
