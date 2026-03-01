const LanguageToolClient = (() => {
    const API_URL = "https://api.languagetool.org/v2/check";

    async function check(text) {
        const params = new URLSearchParams({
            text: text,
            language: "de-DE",
            enabledOnly: "false",
        });

        const response = await fetch(API_URL, {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: params.toString(),
        });

        if (!response.ok) {
            throw new Error(`LanguageTool API error: ${response.status}`);
        }

        const data = await response.json();
        return data.matches.map((match) => ({
            message: match.message,
            offset: match.offset,
            length: match.length,
            context: text.substring(
                Math.max(0, match.offset - 10),
                Math.min(text.length, match.offset + match.length + 10)
            ),
            errorText: text.substring(match.offset, match.offset + match.length),
            replacements: match.replacements.slice(0, 3).map((r) => r.value),
            rule: match.rule ? match.rule.id : "UNKNOWN",
        }));
    }

    return { check };
})();
