class HTMNote {
    constructor() {
        this.notesPath = './notes';
        this.currentFile = null;
        this.editor = null;
        this.notes = [];
        
        this.init();
    }
    
    async init() {
        // Создаем папку для заметок, если её нет
        await this.ensureNotesFolder();
        
        // Инициализируем редактор
        this.initEditor();
        
        // Загружаем список заметок
        await this.loadNotes();
        
        // Настраиваем обработчики событий
        this.setupEventListeners();
    }
    
    async ensureNotesFolder() {
        try {
            await window.api.listFiles(this.notesPath);
        } catch {
            // Папка не существует, создадим её
            const fs = require('fs');
            if (!fs.existsSync(this.notesPath)) {
                fs.mkdirSync(this.notesPath, { recursive: true });
            }
        }
    }
    
    initEditor() {
        this.editor = CodeMirror(document.getElementById('codeEditor'), {
            mode: 'htmlmixed',
            theme: 'dracula',
            lineNumbers: true,
            lineWrapping: true,
            foldGutter: true,
            gutters: ['CodeMirror-linenumbers', 'CodeMirror-foldgutter'],
            autoCloseTags: true,
            matchBrackets: true,
            value: '// Выберите или создайте заметку\n'
        });
        
        this.editor.on('change', () => {
            this.updatePreview();
        });
    }
    
    async loadNotes() {
        try {
            this.notes = await window.api.listFiles(this.notesPath);
            this.renderNotesList();
        } catch (error) {
            console.error('Ошибка загрузки заметок:', error);
        }
    }
    
    renderNotesList() {
        const container = document.getElementById('notesList');
        container.innerHTML = '';
        
        this.notes.forEach(note => {
            const div = document.createElement('div');
            div.className = 'note-item';
            div.dataset.file = note;
            
            const title = document.createElement('div');
            title.className = 'note-title';
            title.textContent = note.replace('.html', '');
            
            div.appendChild(title);
            div.addEventListener('click', () => this.openNote(note));
            
            container.appendChild(div);
        });
    }
    
    async openNote(filename) {
        try {
            const content = await window.api.readFile(`${this.notesPath}/${filename}`);
            this.currentFile = filename;
            this.editor.setValue(content);
            
            // Обновляем активный элемент в списке
            document.querySelectorAll('.note-item').forEach(item => {
                item.classList.remove('active');
            });
            document.querySelector(`[data-file="${filename}"]`).classList.add('active');
            
            document.getElementById('status').textContent = `Открыт: ${filename}`;
        } catch (error) {
            console.error('Ошибка открытия файла:', error);
        }
    }
    
    async saveNote() {
        if (!this.currentFile) {
            await this.createNewNote();
            return;
        }
        
        try {
            const content = this.editor.getValue();
            await window.api.writeFile(`${this.notesPath}/${this.currentFile}`, content);
            document.getElementById('status').textContent = 'Сохранено';
            
            setTimeout(() => {
                document.getElementById('status').textContent = `Открыт: ${this.currentFile}`;
            }, 2000);
        } catch (error) {
            console.error('Ошибка сохранения:', error);
        }
    }
    
    async createNewNote() {
        const timestamp = Date.now();
        const filename = `note-${timestamp}.html`;
        
        try {
            await window.api.createFile(`${this.notesPath}/${filename}`);
            this.currentFile = filename;
            await this.loadNotes(); // Перезагружаем список
            await this.openNote(filename);
        } catch (error) {
            console.error('Ошибка создания заметки:', error);
        }
    }
    
    async deleteCurrentNote() {
        if (!this.currentFile || !confirm('Удалить эту заметку?')) return;
        
        try {
            await window.api.deleteFile(`${this.notesPath}/${this.currentFile}`);
            this.currentFile = null;
            this.editor.setValue('// Выберите или создайте заметку\n');
            await this.loadNotes();
        } catch (error) {
            console.error('Ошибка удаления:', error);
        }
    }
    
    updatePreview() {
        const preview = document.getElementById('previewPane');
        const content = this.editor.getValue();
        
        // Очищаем iframe и создаем новый
        preview.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = 'none';
        
        preview.appendChild(iframe);
        
        // Записываем контент в iframe
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        iframeDoc.open();
        iframeDoc.write(content);
        iframeDoc.close();
    }
    
    setupEventListeners() {
        // Кнопка сохранения
        document.getElementById('saveBtn').addEventListener('click', () => this.saveNote());
        
        // Кнопка новой заметки
        document.getElementById('newNote').addEventListener('click', () => this.createNewNote());
        
        // Горячие клавиши
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 's') {
                e.preventDefault();
                this.saveNote();
            }
            
            if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                e.preventDefault();
                this.createNewNote();
            }
            
            if ((e.ctrlKey || e.metaKey) && e.key === 'Delete') {
                e.preventDefault();
                this.deleteCurrentNote();
            }
        });
        
        // Переключение вкладок
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabType = e.target.dataset.tab;
                this.switchTab(tabType);
            });
        });
        
        // Поиск
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchNotes(e.target.value);
        });
    }
    
    switchTab(tabType) {
        const editor = document.querySelector('.code-editor');
        const preview = document.querySelector('.preview-pane');
        
        // Обновляем активные вкладки
        document.querySelectorAll('.tab').forEach(t => {
            t.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabType}"]`).classList.add('active');
        
        // Переключаем режимы отображения
        switch(tabType) {
            case 'editor':
                editor.style.display = 'block';
                preview.style.display = 'none';
                preview.style.flex = '0';
                editor.style.flex = '1';
                break;
            case 'preview':
                editor.style.display = 'none';
                preview.style.display = 'block';
                preview.style.flex = '1';
                editor.style.flex = '0';
                this.updatePreview();
                break;
            case 'split':
                editor.style.display = 'block';
                preview.style.display = 'block';
                editor.style.flex = '1';
                preview.style.flex = '1';
                this.updatePreview();
                break;
        }
    }
    
    searchNotes(query) {
        const items = document.querySelectorAll('.note-item');
        items.forEach(item => {
            const title = item.querySelector('.note-title').textContent.toLowerCase();
            if (title.includes(query.toLowerCase())) {
                item.style.display = 'block';
            } else {
                item.style.display = 'none';
            }
        });
    }
}

// Запуск приложения
document.addEventListener('DOMContentLoaded', () => {
    window.app = new HTMNote();
});