import re
import os

def clean_english(text):
    longer_prepositions = ['with', 'for', 'about', 'from', 'between', 'against', 'into', 'under', 'through']
    res = text
    for p in longer_prepositions:
        res = re.sub(f'([a-z])({p})$', r'\1 \2', res, flags=re.IGNORECASE)
    
    targeted = {
        'dependon': 'Depend on',
        'listento': 'Listen to',
        'referto': 'Refer to',
        'workas': 'Work as',
        'readyfor': 'Ready for',
        'applyfor': 'Apply for',
        'famousfor': 'Famous for',
        'waitfor': 'Wait for',
        'goodat': 'Good at',
        'keenon': 'Keen on',
        'fondof': 'Fond of',
        'proudof': 'Proud of',
        'guiltyof': 'Guilty of',
        'afraidof': 'Afraid of',
        'awareof': 'Aware of',
        'tiredof': 'Tired of',
        'scaredof': 'Scared of'
    }
    low_res = res.lower().replace(" ", "")
    if low_res in targeted:
        res = targeted[low_res]
    
    joins = {
        'haveanoperation': 'Have an operation',
        'takeanexam': 'Take an exam',
        'takepartin': 'Take part in',
        'feellike': 'Feel like',
        'akindof': 'A kind of',
        'afanof': 'A fan of',
        'agameagainst': 'A game against',
        'abook(bysb)about': 'A book (by sb) about',
        'informsbabout': 'Inform sb about'
    }
    for k, v in joins.items():
        if k in low_res:
            res = v
            break

    if res == text:
        res = res.capitalize()
            
    replacements = {
        'Boardgame': 'Board game',
        'Videogame': 'Video game',
        'Classicalmusic': 'Classical music',
        'Folkmusic': 'Folk music',
        'Havefun': 'Have fun',
        'Phrasalverbs': 'Phrasal verbs',
        'Prepositionalphrases': 'Prepositional phrases',
        'Wordformation': 'Word formation',
        'Wordpatterns': 'Word patterns',
        'Bodyandlifestyle': 'Body and lifestyle',
        'Learninganddoing': 'Learning and doing',
        'Comingandgoing': 'Coming and going',
        'Friendsandrelations': 'Friends and relations',
        'Buyingandselling': 'Buying and selling',
        'Inventionsanddiscoveries': 'Inventions and discoveries',
        'Sendingandreceiving': 'Sending and receiving',
        'Peopleanddailylife': 'People and daily life',
        'Workingandearning': 'Working and earning',
        'Creatingandbuilding': 'Creating and building',
        'Natureandtheuniverse': 'Nature and the universe',
        'Laughingandcrying': 'Laughing and crying',
        'Problemsandsolutions': 'Problems and solutions'
    }
    for k, v in replacements.items():
        if k.lower() in res.lower().replace(" ", ""):
            res = v
            
    return res

def clean_uzbek(text):
    words_to_split = [
        'qilmoq', 'bo\'lmoq', 'etmoq', 'bermoq', 'olmoq', 'chiqmoq', 'ketmoq',
        'uchun', 'bilan', 'haqida', 'orqali', 'yoki', 'sifatida', 'tashkil', 'hosil',
        'kerak', 'mumkin', 'emas', 'chiqish', 'yozish', 'o\'qish', 'aytmoq'
    ]
    res = text
    for w in words_to_split:
        res = re.sub(f'([^ ])({w})', r'\1 \2', res)
        res = re.sub(f'({w})([^ ])', r'\1 \2', res)
    
    res = res.replace('mu va ffaqiyat', 'muvaffaqiyat')
    res = res.replace('mu va ffaqiyatli', 'muvaffaqiyatli')
    res = res.replace('mu va ffaqiyatsiz', 'muvaffaqiyatsiz')
    
    joins = {
        'hayottarzi': 'hayot tarzi',
        'taxtalio\'yin': 'taxtali o\'yin',
        'vaqtichog\'lik': 'vaqt ichog\'lik',
        'o\'rganishvabajarish': "o'rganish va bajarish",
        'kelishvaborish': "kelish va borish",
        'do\'stlarvaaloqalar': "do'stlar va aloqalar",
        'sotibolishvasotish': "sotib olish va sotish",
        'ixtirovakashfiyotlar': "ixtiro va kashfiyotlar",
        'jo\'natishvaqabulqilish': "jo'natish va qabul qilish",
        'odamlarvaodatiyhayot': "odamlar va odatiy hayot",
        'ishlashvapultopish': "ishlash va pul topish",
        'tanavahayottarzi': "tana va hayot tarzi",
        'yaratishvabunyodetish': "yaratish va bunyod etish",
        'tabiatvaborliq': "tabiat va borliq",
        'kulishvayig\'lash': "kulish va yig'lash",
        'muammolarvayechimlar': "muammolar va yechimlar"
    }
    for k, v in joins.items():
        if k in res:
            res = res.replace(k, v)
            
    res = res.replace(',', ' / ')
    return res.strip()

def process_wordlist(input_path, output_path):
    if not os.path.exists(input_path):
        print(f"Error: {input_path} not found")
        return

    with open(input_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()

    output = []
    output.append("const RAW_DATA = `")
    output.append("Destination B1 - Inglizcha-O'zbekcha Lug'at")
    output.append("")

    sections = [
        "Topic vocabulary", "Phrasal verbs", "Prepositional phrases", 
        "Word formation", "Word patterns", "verbs", "nouns", "adjectives", 
        "Topicvocabulary", "Phrasalverbs", "Prepositionalphrases", "Wordformation", "Wordpatterns"
    ]

    start_index = 0
    for i, line in enumerate(lines):
        if re.search(r'Unit\s*3\.', line) and "-" in line:
            start_index = i
            break

    i = start_index
    while i < len(lines):
        line = lines[i].strip()
        if not line or line.isdigit():
            i += 1
            continue
            
        unit_match = re.match(r'Unit\s*(\d+)\.\s*(.+)', line)
        if not unit_match:
            unit_match = re.match(r'Unit(\d+)\.(.+)', line)
            
        if unit_match:
            unit_num = unit_match.group(1)
            unit_name = unit_match.group(2).replace('-', ' - ')
            unit_name = re.sub(r'\.+\d+$', '', unit_name).strip()
            unit_name = clean_uzbek(unit_name)
            output.append("")
            output.append(f"Unit {unit_num}: {unit_name.capitalize()}")
            i += 1
            continue
            
        if any(line.lower() == s.lower() for s in sections):
            i += 1
            continue

        if '-' in line:
            full_line = line
            j = i + 1
            while j < len(lines):
                next_line = lines[j].strip()
                if not next_line:
                    j += 1
                    continue
                if '-' in next_line or any(next_line.lower() == s.lower() for s in sections) or re.match(r'Unit\s*\d+', next_line) or next_line.isdigit():
                    break
                full_line += " " + next_line
                j += 1
            
            parts = full_line.split('-', 1)
            if len(parts) == 2:
                eng = clean_english(parts[0].strip())
                uzb = clean_uzbek(parts[1].strip())
                eng = eng[:1].upper() + eng[1:]
                output.append(f"    {eng} – {uzb}")
            i = j
            continue
        i += 1
                
    output.append("`;")
    
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(output))
    print(f"Successfully wrote to {output_path}")

if __name__ == "__main__":
    process_wordlist('wordlist.txt', 'data.js')
