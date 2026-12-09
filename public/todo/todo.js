class TodoApi {
  constructor() {
    this.baseUrl = '/api/v1/todos';
  }

  async request(url, options = {}) {
    const response = await fetch(url, options);

    // 削除成功時はレスポンス本文がない
    if (response.status === 204) {
      return null;
    }

    const result = await response.json();

    // エラー応答の処理
    if (!response.ok || result.status !== 'success') {
      throw new Error(
        `${result.code || 'ERROR'}: ${
          result.message || '通信に失敗しました'
        }`
      );
    }

    return result.data;
  }

  // REQ-01：TODO一覧取得
  async getTodos() {
    return this.request(this.baseUrl);
  }

  // REQ-02：TODO新規登録
  async createTodo(title) {
    return this.request(this.baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title })
    });
  }

  // REQ-03：完了状態の更新
  async updateCompletion(id, isCompleted) {
    return this.request(`${this.baseUrl}/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ isCompleted })
    });
  }

  // REQ-04：TODO削除
  async deleteTodo(id) {
    return this.request(`${this.baseUrl}/${id}`, {
      method: 'DELETE'
    });
  }
}

const api = new TodoApi();

const form = document.getElementById('todo-form');
const titleInput = document.getElementById('todo-title');
const todoList = document.getElementById('todo-list');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('error');

// TODO一覧の表示
async function loadTodos() {
  loading.hidden = false;
  errorMessage.textContent = '';
  todoList.replaceChildren();

  try {
    const todos = await api.getTodos();

    if (todos.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'TODOがありません';
      todoList.appendChild(li);
      return;
    }

    for (const todo of todos) {
      const li = document.createElement('li');

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = todo.isCompleted;

      const title = document.createElement('span');
      title.textContent = todo.title;

      if (todo.isCompleted) {
        title.style.textDecoration = 'line-through';
      }

      // 完了状態の更新
      checkbox.addEventListener('change', async () => {
        try {
          errorMessage.textContent = '';
          await api.updateCompletion(todo.id, checkbox.checked);
          await loadTodos();
        } catch (error) {
          checkbox.checked = todo.isCompleted;
          errorMessage.textContent = error.message;
        }
      });

      // 削除ボタン
      const deleteButton = document.createElement('button');
      deleteButton.textContent = '削除';

      deleteButton.addEventListener('click', async () => {
        try {
          errorMessage.textContent = '';
          await api.deleteTodo(todo.id);
          await loadTodos();
        } catch (error) {
          errorMessage.textContent = error.message;
        }
      });

      li.append(checkbox, title, deleteButton);
      todoList.appendChild(li);
    }
  } catch (error) {
    errorMessage.textContent = error.message;
  } finally {
    loading.hidden = true;
  }
}

// TODOの新規登録
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorMessage.textContent = '';

  try {
    await api.createTodo(titleInput.value);
    titleInput.value = '';
    await loadTodos();
  } catch (error) {
    errorMessage.textContent = error.message;
  }
});

// 初期表示
loadTodos();