import os

# Налаштування
PROJECT_PATH = "."  # Поточна папка
OUTPUT_FILE = "project_dump.txt"
# Список папок та файлів, які слід ігнорувати (щоб не засмічувати файл)
EXCLUDE_DIRS = {'.git', '__pycache__', 'venv', '.vscode', 'storage'}
EXCLUDE_FILES = {OUTPUT_FILE, 'project_to_txt.py', 'User.jpg', 'favicon.ico'}
# Дозволені розширення файлів
ALLOWED_EXTENSIONS = {'.py', '.html', '.css', '.js', '.json', '.txt', '.md'}

def generate_tree(path, indent=""):
    """Генерує візуальне дерево структури проєкту."""
    tree_str = ""
    items = sorted(os.listdir(path))
    items = [i for i in items if i not in EXCLUDE_DIRS and i not in EXCLUDE_FILES]
    
    for i, item in enumerate(items):
        is_last = (i == len(items) - 1)
        connector = "└── " if is_last else "├── "
        
        tree_str += f"{indent}{connector}{item}\n"
        
        full_path = os.path.join(path, item)
        if os.path.isdir(full_path):
            extension = "    " if is_last else "│   "
            tree_str += generate_tree(full_path, indent + extension)
            
    return tree_str

def collect_files():
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as outfile:
        # 1. Записуємо заголовок та дерево проєкту
        outfile.write("="*80 + "\n")
        outfile.write(" PROJECT STRUCTURE\n")
        outfile.write("="*80 + "\n\n")
        outfile.write(f"Root: {os.path.abspath(PROJECT_PATH)}\n")
        outfile.write(generate_tree(PROJECT_PATH))
        outfile.write("\n" + "="*80 + "\n\n")

        # 2. Обходимо файли та записуємо їх вміст
        for root, dirs, files in os.walk(PROJECT_PATH):
            # Фільтруємо папки
            dirs[:] = [d for d in dirs if d not in EXCLUDE_DIRS]
            
            for file in sorted(files):
                if file in EXCLUDE_FILES:
                    continue
                
                ext = os.path.splitext(file)[1].lower()
                if ext in ALLOWED_EXTENSIONS:
                    full_path = os.path.join(root, file)
                    rel_path = os.path.relpath(full_path, PROJECT_PATH)
                    
                    # ASCII Розділювач для файлу
                    outfile.write("\n" + "#"*80 + "\n")
                    outfile.write(f"### FILE: {rel_path}\n")
                    outfile.write("#"*80 + "\n\n")
                    
                    try:
                        with open(full_path, 'r', encoding='utf-8') as infile:
                            outfile.write(infile.read())
                    except Exception as e:
                        outfile.write(f"[ERROR READING FILE {rel_path}: {e}]\n")
                    
                    outfile.write("\n\n")

    print(f"✅ Готово! Весь проєкт зібрано у файл: {OUTPUT_FILE}")

if __name__ == "__main__":
    collect_files()