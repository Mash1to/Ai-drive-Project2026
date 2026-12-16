const questionForm = document.getElementById('questionForm');
const promptInput = document.getElementById('prompt');
const submitButton = document.getElementById('submitButton');
const statusMessage = document.getElementById('statusMessage');
const errorMessage = document.getElementById('errorMessage');
const historyList = document.getElementById('historyList');

let busy = false;
let historyItems = [];

// 操作状態の切り替え
function setBusy(value) {
    busy = value;
    promptInput.disabled = value;
    submitButton.disabled = value;
}

// 履歴データの形式確認
function isValidItem(item) {
    return item !== null &&
        typeof item === 'object' &&
        Number.isInteger(item.id) &&
        typeof item.prompt === 'string' &&
        typeof item.response === 'string' &&
        typeof item.createdAt === 'string' &&
        !Number.isNaN(Date.parse(item.createdAt));
}

// 履歴の描画
function renderHistory() {
    historyList.replaceChildren();

    if (historyItems.length === 0) {
        const message = document.createElement('p');
        message.textContent = '履歴がありません';
        historyList.appendChild(message);
        return;
    }

    historyItems.forEach(item => {
        const article = document.createElement('article');

        const question = document.createElement('p');
        question.textContent = '質問：' + item.prompt;

        const answer = document.createElement('p');
        answer.textContent = '回答：' + item.response;
        answer.style.whiteSpace = 'pre-wrap';

        const date = document.createElement('p');
        date.textContent = '日時：' +
            new Date(item.createdAt).toLocaleString('ja-JP');

        article.appendChild(question);
        article.appendChild(answer);
        article.appendChild(date);
        article.appendChild(document.createElement('hr'));

        historyList.appendChild(article);
    });
}

// 共通通信処理（45秒でタイムアウト）
async function requestJson(url, options = {}) {
    const controller = new AbortController();

    const timer = setTimeout(() => {
        controller.abort();
    }, 45000);

    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error('通信失敗');
        }

        return await response.json();

    } finally {
        clearTimeout(timer);
    }
}

// 履歴取得API
async function loadHistory() {
    setBusy(true);

    statusMessage.textContent = '履歴を取得しています...';
    errorMessage.textContent = '';

    try {
        const data = await requestJson('/api/ai/history', {
            cache: 'no-store'
        });

        if (
            data?.success !== true ||
            !Array.isArray(data.items) ||
            !data.items.every(isValidItem)
        ) {
            throw new Error('不正なレスポンス');
        }

        historyItems = data.items.slice(0, 20);

        renderHistory();

    } catch {
        historyList.replaceChildren();
        errorMessage.textContent = '質問履歴の取得に失敗しました';

    } finally {
        statusMessage.textContent = '';
        setBusy(false);
    }
}

// 質問送信処理
questionForm.addEventListener('submit', async event => {
    event.preventDefault();

    // 重複送信の防止
    if (busy) {
        return;
    }

    errorMessage.textContent = '';
    statusMessage.textContent = '';

    const prompt = promptInput.value.trim();
    const length = Array.from(prompt).length;

    // 入力検証
    if (length < 1 || length > 2000) {
        errorMessage.textContent =
            '質問は1〜2000文字で入力してください';
        return;
    }

    setBusy(true);

    statusMessage.textContent = 'AIが回答を生成しています...';

    try {
        const data = await requestJson('/api/ai/ask', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prompt })
        });

        // 成功レスポンスの確認
        if (
            data?.success !== true ||
            !isValidItem(data.item)
        ) {
            throw new Error('不正なレスポンス');
        }

        // 保存された質問と回答を履歴の先頭に追加
        historyItems = [
            data.item,
            ...historyItems.filter(item => item.id !== data.item.id)
        ].slice(0, 20);

        renderHistory();

        // 成功時のみ入力内容を消去
        promptInput.value = '';

        statusMessage.textContent =
            '回答を取得して保存しました';

    } catch (error) {
        statusMessage.textContent = '';

        if (error.name === 'AbortError') {
            errorMessage.textContent =
                '通信がタイムアウトしました。再送信する前に履歴を確認してください。';
        } else {
            errorMessage.textContent =
                '質問の送信に失敗しました。再送信する前に履歴を確認してください。';
        }

    } finally {
        setBusy(false);
    }
});

// 初期履歴取得
loadHistory();