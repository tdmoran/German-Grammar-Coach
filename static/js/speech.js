const SpeechManager = (() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    function isSupported() {
        return !!SpeechRecognition;
    }

    function create(callbacks) {
        const recognition = new SpeechRecognition();
        recognition.lang = "de-DE";
        recognition.continuous = true;
        recognition.interimResults = true;

        let finalTranscript = "";

        recognition.onresult = (event) => {
            let interim = "";
            for (let i = event.resultIndex; i < event.results.length; i++) {
                const text = event.results[i][0].transcript;
                if (event.results[i].isFinal) {
                    finalTranscript += text;
                } else {
                    interim += text;
                }
            }
            callbacks.onResult(finalTranscript, interim);
        };

        recognition.onerror = (event) => {
            if (event.error !== "aborted") {
                callbacks.onError(event.error);
            }
        };

        recognition.onend = () => {
            callbacks.onEnd(finalTranscript);
        };

        return {
            start() {
                finalTranscript = "";
                recognition.start();
            },
            stop() {
                recognition.stop();
            },
        };
    }

    return { isSupported, create };
})();
