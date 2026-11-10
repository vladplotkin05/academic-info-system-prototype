export type PortalLang = 'SK' | 'EN' | 'UA';

// Komplexný slovník fráz a pojmov MAIS TUKE (SK -> [EN, UA])
// Zoradené pri aplikácii od najdlhších po najkratšie, aby sa najprv preložili celé vety a následne dynamické časti.
const DICTIONARY: [string, string, string][] = [
  // Hlavička a navigácia
  ['TECHNICKÁ UNIVERZITA V KOŠICIACH', 'TECHNICAL UNIVERSITY OF KOŠICE', 'ТЕХНІЧНИЙ УНІВЕРСИТЕТ У КОШИЦЯХ'],
  ['Technická univerzita v Košiciach', 'Technical University of Košice', 'Технічний університет у Кошицях'],
  ['Modulárny Akademický Informačný Systém', 'Modular Academic Information System', 'Модульна академічна інформаційна система'],
  ['Ústav výpočtovej techniky (ÚVT TUKE)', 'Institute of Computer Technology (ICT TUKE)', 'Інститут обчислювальної техніки (ÚVT TUKE)'],
  ['Posledné prihlásenie', 'Last login', 'Останній вхід'],
  ['Prihlásený používateľ', 'Logged in user', 'Авторизований користувач'],
  ['Akademický rok', 'Academic year', 'Академічний рік'],
  ['2026/2027 (Všetky)', '2026/2027 (All)', '2026/2027 (Усі)'],
  ['Odhlásiť', 'Log out', 'Вийти'],
  ['Zavrieť detail študenta', 'Close student details', 'Закрити деталі студента'],
  ['Zavrieť detail', 'Close details', 'Закрити деталі'],
  ['Zavrieť', 'Close', 'Закрити'],
  ['Dokumenty', 'Documents', 'Документи'],
  ['Môj profil', 'My Profile', 'Мій профіль'],

  // Úvod (Dashboard)
  ['Zapísané predmety (2026/2027)', 'Enrolled courses (2026/2027)', 'Записані предмети (2026/2027)'],
  ['Súčet kreditov:', 'Total credits:', 'Сума кредитів:'],
  ['Vážený študijný priemer (VŠP)', 'Weighted Study Average (GPA)', 'Зважений середній бал (VŠP)'],
  ['Nárok na motivačné odborové štipendium', 'Eligible for motivational scholarship', 'Право на мотиваційну стипендію'],
  ['Ubytovanie ŠDaJ TUKE', 'Dormitory Accommodation TUKE', 'Проживання у гуртожитку ŠDaJ TUKE'],
  ['Stav zápisného listu', 'Enrollment sheet status', 'Статус записного листа'],
  ['Aktuálne oznamy a harmonogram akademického roka 2026/2027', 'Current announcements & schedule for academic year 2026/2027', 'Актуальні оголошення та графік навчального року 2026/2027'],

  // Ubytovanie (Dormitory Module)
  ['Ubytovanie — ŠDaJ TUKE', 'Dormitory Accommodation — ŠDaJ TUKE', 'Гуртожитки — ŠDaJ TUKE'],
  ['Variabilný symbol pre platby za ubytovanie:', 'Variable symbol for dormitory payments:', 'Варіабельний символ для оплати гуртожитку:'],
  ['1. Prehľad ubytovania, Kaucia & Vyhodnotenie (15 kritérií)', '1. Accommodation Overview, Deposit & Evaluation (15 criteria)', '1. Огляд проживання, Застава та Оцінювання (15 критеріїв)'],
  ['2. Podať žiadosť: Dotazník + Grafický výber izby (Blok / Poschodie)', '2. Apply: Questionnaire + Graphical Room Picker (Block / Floor)', '2. Подати заяву: Опитувальник + Графічний вибір кімнати (Блок / Поверх)'],
  ['3. Panel Ubytovačky (Správa ŠDaJ —', '3. Dormitory Manager Panel (ŠDaJ Admin —', '3. Панель завідувачки гуртожитку (Управління ŠDaJ —'],
  ['Prehľad ubytovania počas štúdia', 'Accommodation History During Studies', 'Історія проживання під час навчання'],
  ['Ubytovanie (Internát, Blok, Izba, Poschodie)', 'Accommodation (Dormitory, Block, Room, Floor)', 'Проживання (Гуртожиток, Блок, Кімната, Поверх)'],
  ['Aktuálne ubytovaný', 'Currently accommodated', 'Зараз проживає'],
  ['Rozhodnutie kaucie za ubytovanie', 'Dormitory Deposit Decision', 'Рішення щодо застави за проживання'],
  ['Dátum rozhodnutia', 'Decision date', 'Дата рішення'],
  ['Splatnosť', 'Due date', 'Термін оплати'],
  ['Čiastka', 'Amount', 'Сума'],
  ['Číslo účtu / IBAN', 'Account number / IBAN', 'Номер рахунку / IBAN'],
  ['Dátum platby', 'Payment date', 'Дата оплати'],
  ['Uhradené', 'Paid', 'Сплачено'],
  ['Dátum vrátenia', 'Refund date', 'Дата повернення'],
  ['Vrátená suma', 'Refunded amount', 'Повернена сума'],
  ['Detail kaucie za ubytovanie (ŠD Jedlíkova 9, Košice)', 'Accommodation Deposit Details (ŠD Jedlíkova 9, Košice)', 'Деталі застави за проживання (ŠD Jedlíkova 9, Кошиці)'],
  ['Žiadosť o ubytovanie na akademický rok 2026/2027', 'Dormitory Application for Academic Year 2026/2027', 'Заява на поселення у гуртожиток на 2026/2027 н.р.'],
  ['Upraviť dotazník / Zmeniť izbu na mape poschodia →', 'Edit questionnaire / Change room on floor map →', 'Редагувати опитувальник / Змінити кімнату на плані поверху →'],
  ['Stav žiadosti:', 'Application status:', 'Статус заяви:'],
  ['Akceptovaná (Pridelená izba)', 'Accepted (Room assigned)', 'Акцептовано (Кімнату призначено)'],
  ['Ubytovacie zariadenie:', 'Dormitory facility:', 'Заклад проживання (гуртожиток):'],
  ['Poznámka referenta:', 'Officer note:', 'Примітка референта:'],
  ['Ubytovanie pridelené podľa bodového poradia a výberu izby', 'Accommodation assigned based on point ranking and room selection', 'Проживання надано згідно з рейтингом балів та вибором кімнати'],
  ['Vyhodnotenie kritérií žiadosti (15 kritérií TUKE)', 'Application Criteria Evaluation (15 TUKE criteria)', 'Оцінювання критеріїв заяви (15 критеріїв TUKE)'],
  ['Kritérium', 'Criterion', 'Критерій'],
  ['Odpoveď', 'Answer', 'Відповідь'],
  ['Body', 'Points', 'Бали'],
  ['prospech - vážený študijný priemer', 'academic performance - weighted study average', 'успішність - зважений середній бал'],
  ['končiace ročníky (1. a 2. stupeň)', 'graduating years (1st and 2nd degree)', 'випускні курси (1-й та 2-й ступінь)'],
  ['vzdialenosť fakulty od miesta trvalého bydliska', 'distance of faculty from permanent residence', 'відстань факультету від місця постійного проживання'],
  ['reprezentácia TUKE alebo fakulty', 'official representation of TUKE or faculty', 'представництво TUKE або факультету'],
  ['členstvo v AS fakulty alebo TU', 'membership in Academic Senate of faculty or TUKE', 'членство в Академічному сенаті факультету або TUKE'],
  ['členstvo v štud. org. (BEST, IAESTE, IFMMS)', 'membership in student org. (BEST, IAESTE, IFMMS)', 'членство у студ. орг. (BEST, IAESTE, IFMMS)'],
  ['členstvo v štud. radách (Študentská rada ŠD)', 'membership in Student Dormitory Council (Študentská rada ŠD)', 'членство у Студентській раді гуртожитку (Študentská rada ŠD)'],
  ['členstvo v štud. polícii (Študentská polícia ŠD)', 'membership in Student Dormitory Police (Študentská polícia ŠD)', 'членство у Студентській поліції гуртожитку (Študentská polícia ŠD)'],
  ['pís. pochvala udelená rektorom, dekanom alebo ŠD', 'written commendation by Rector, Dean or Dormitory', 'письмова подяка від ректора, декана або гуртожитку'],
  ['písomné napomenutie udelené ŠD', 'written reprimand issued by Dormitory', 'письмова догана (попередження) від гуртожитку'],
  ['Predchádzajúce štúdium neukončené na TUKE, nadštandardná dĺžka štúdia', 'Previous unfinished study at TUKE / exceeded standard length', 'Попереднє незавершене навчання в TUKE / перевищений термін'],
  ['podmienečné zrušenie ubytovania udelené ŠD', 'conditional revocation of accommodation by Dormitory', 'умовне позбавлення місця в гуртожитку'],
  ['členstvo v rade študijného programu', 'membership in Study Program Board', 'членство в раді освітньої програми'],
  ['členstvo v PC-Klube TUKE (správca siete ŠD)', 'membership in PC-Club TUKE (Dormitory network admin)', 'членство в ПК-Клубі TUKE (адміністратор мережі гуртожитку)'],
  ['zvýhodnené ubytovanie (zdravotné / sociálne)', 'priority accommodation (medical / social reasons)', 'пільгове поселення (медичні / соціальні причини)'],
  ['Celkový počet bodov:', 'Total points:', 'Загальна кількість балів:'],
  ['Hranica bodov pre pridelenie ubytovania v 1. kole:', 'Minimum point threshold for 1st round allocation:', 'Прохідний бал для поселення в 1-му колі:'],

  // Grafický výber izby a dotazník
  ['Krok 1: Grafický výber internátu, bloku, poschodia a konkrétnej izby', 'Step 1: Graphical selection of dormitory, block, floor and room', 'Крок 1: Графічний вибір гуртожитку, блоку, поверху та конкретної кімнати'],
  ['Nemusíte nič vypisovať ručne — kliknite na blok, poschodie a vyberte si voľnú izbu priamo na pláne chodby.', 'No manual typing needed — click a block, floor and pick an available room directly on the corridor map.', 'Нічого не потрібно вводити вручну — оберіть блок, поверх та вільну кімнату прямо на схемі коридору.'],
  ['1. Študentský domov TUKE', '1. TUKE Student Dormitory', '1. Студентський гуртожиток TUKE'],
  ['2. Výber bloku (A / B / C / D)', '2. Select Block (A / B / C / D)', '2. Вибір блоку (A / B / C / D)'],
  ['3. Výber poschodia (1. – 6. poschodie)', '3. Select Floor (1st – 6th floor)', '3. Вибір поверху (1-й – 6-й поверх)'],
  ['Pôdorys chodby:', 'Corridor floor plan:', 'План коридору поверху:'],
  ['Voľná / 1 voľné lôžko', 'Available / 1 free bed', 'Вільна / 1 вільне ліжко'],
  ['Vaša zvolená izba', 'Your selected room', 'Ваша обрана кімната'],
  ['Plne obsadená (2/2)', 'Fully occupied (2/2)', 'Повністю зайнята (2/2)'],
  ['✓ 2 voľné lôžka', '✓ 2 free beds', '✓ 2 вільні ліжка'],
  ['Krok 2: Dotazník žiadateľa o ubytovanie (Výpočet bodov podľa kritérií ŠDaJ TUKE)', 'Step 2: Applicant Questionnaire (Point calculation per ŠDaJ TUKE criteria)', 'Крок 2: Опитувальник заявника на поселення (Розрахунок балів за критеріями ŠDaJ TUKE)'],
  ['Označte vaše aktivity v študentskej samospráve a študijné výsledky pre automatický výpočet bodov.', 'Check your student self-government activities and academic results for automatic point calculation.', 'Позначте вашу активність у студентському самоврядуванні та навчальні результати для автоматичного підрахунку балів.'],
  ['Vypočítané body spolu:', 'Total calculated points:', 'Розраховані бали разом:'],
  ['1. Body za prospech — Vážený študijný priemer (max. 100 b.)', '1. Academic performance points — Weighted Study Average (max. 100 pts)', '1. Бали за успішність — Зважений середній бал (макс. 100 б.)'],
  ['2. Dopravná vzdialenosť od trvalého bydliska (km)', '2. Travel distance from permanent residence (km)', '2. Транспортна відстань від місця постійного проживання (км)'],
  ['3. Končiaci ročník 1. alebo 2. stupňa štúdia (+30 b.)', '3. Final/graduating year of 1st or 2nd degree (+30 pts)', '3. Випускний курс 1-го або 2-го ступеня навчання (+30 б.)'],
  ['4. Oficiálna reprezentácia TUKE alebo fakulty (+25 b.)', '4. Official representation of TUKE or faculty (+25 pts)', '4. Офіційне представництво TUKE або факультету (+25 б.)'],
  ['5. Členstvo v Akademickom senáte fakulty alebo TUKE (+20 b.)', '5. Member of Academic Senate of faculty or TUKE (+20 pts)', '5. Членство в Академічному сенаті факультету або TUKE (+20 б.)'],
  ['6. Členstvo v štud. organizácii BEST / IAESTE / IFMMS (+20 b.)', '6. Member of student organization BEST / IAESTE / IFMMS (+20 pts)', '6. Членство у студ. організації BEST / IAESTE / IFMMS (+20 б.)'],
  ['7. Členstvo v Študentskej rade ŠD (+30 b.)', '7. Member of Student Dormitory Council — Študentská rada ŠD (+30 pts)', '7. Членство у Студентській раді гуртожитку (+30 б.)'],
  ['8. Členstvo v Študentskej polícii ŠD (+30 b.)', '8. Member of Student Dormitory Police — Študentská polícia ŠD (+30 pts)', '8. Членство у Студентській поліції гуртожитку (+30 б.)'],
  ['9. Písomná pochvala udelená rektorom, dekanom alebo ŠD (+20 b.)', '9. Written commendation by Rector, Dean or Dormitory (+20 pts)', '9. Письмова подяка від ректора, декана або гуртожитку (+20 б.)'],
  ['10. Členstvo v rade študijného programu (+15 b.)', '10. Member of Study Program Board (+15 pts)', '10. Членство в раді освітньої програми (+15 б.)'],
  ['11. Členstvo v PC-Klube TUKE — správca siete ŠD (+25 b.)', '11. Member of PC-Club TUKE — Dormitory network admin (+25 pts)', '11. Членство у ПК-Клубі TUKE — адміністратор мережі (+25 б.)'],
  ['12. Zvýhodnené ubytovanie (zdravotné / sociálne) (+40 b.)', '12. Priority accommodation (medical / social) (+40 pts)', '12. Пільгове поселення (медичні / соціальні причини) (+40 б.)'],
  ['13. Predchádzajúce štúdium neukončené na TUKE / nadštandardná dĺžka (-30 b.)', '13. Previous unfinished study at TUKE / exceeded standard length (-30 pts)', '13. Попереднє незавершене навчання в TUKE / перевищений термін (-30 б.)'],
  ['14. Písomné napomenutie udelené ŠD (-50 b.)', '14. Written reprimand issued by Dormitory (-50 pts)', '14. Письмова догана від гуртожитку (-50 б.)'],
  ['15. Podmienečné zrušenie ubytovania udelené ŠD (-100 b.)', '15. Conditional revocation of accommodation (-100 pts)', '15. Умовне позбавлення місця в гуртожитку (-100 б.)'],
  ['Potvrdiť dotazník a rezervovať izbu č.', 'Confirm questionnaire & reserve room No.', 'Підтвердити опитувальник та забронювати кімнату №'],

  // Panel Ubytovačky
  ['Ubytovaní študenti v zozname', 'Accommodated students in registry', 'Поселені студенти у списку'],
  ['ŠD Jedlíkova 9 (Bloky A – D, 1. – 6. posch.)', 'ŠD Jedlíkova 9 (Blocks A – D, Floors 1 – 6)', 'Гуртожиток Jedlíkova 9 (Блоки A – D, 1–6 поверхи)'],
  ['Štud. rada / Polícia / PC-Klub', 'Student Council / Police / PC-Club', 'Студ. рада / Поліція / ПК-Клуб'],
  ['aktívnych členov', 'active members', 'активних членів'],
  ['Samospráva a správcovia siete ŠD', 'Dormitory self-government & network admins', 'Самоврядування та адміни мережі гуртожитку'],
  ['Napomenutia a pripomenutia', 'Reprimands and Warnings', 'Догани та попередження'],
  ['Zrážka -15 až -100 bodov', 'Deduction of -15 to -100 points', 'Зняття від -15 до -100 балів'],
  ['Evidované pokuty', 'Recorded Fines', 'Зареєстровані штрафи'],
  ['Kontroly izieb a nočný kľud', 'Room inspections & night quiet hours', 'Перевірки кімнат та нічний спокій'],
  ['Grafická mapa poschodí a izieb — Kto kde býva (Prehľad pre Ubytovačku)', 'Graphical Floor & Room Map — Who Lives Where (Dormitory Manager View)', 'Графічна карта поверхів та кімнат — Хто де проживає (Огляд для завідувачки)'],
  ['Prepnite blok a poschodie pre zobrazenie obsadenosti izieb. Kliknutím na študenta otvoríte jeho detailnú kartu.', 'Switch block and floor to view room occupancy. Click on any student to open their detailed card.', 'Перемкніть блок і поверх для перегляду заселеності кімнат. Натисніть на студента, щоб відкрити його детальну картку.'],
  ['Voľná izba — pripravená na ubytovanie', 'Available room — ready for accommodation', 'Вільна кімната — готова до поселення'],
  ['Prehľad všetkých', 'Overview of all', 'Огляд усіх'],
  ['ubytovaných študentov. Kliknite na „Detail študenta“ pre zobrazenie kompletnej karty alebo priamo upravte funkciu, napomenutie či pokutu.', 'accommodated students. Click "Student details" to inspect the full dossier or directly edit roles, reprimands or fines.', 'поселених студентів. Натисніть «Деталі студента» для перегляду повної картки або одразу змініть роль, догану чи штраф.'],
  ['Všetky bloky (A – D)', 'All blocks (A – D)', 'Усі блоки (A – D)'],
  ['Všetci študenti', 'All students', 'Усі студенти'],
  ['S napomenutím alebo pokutou', 'With reprimand or fine', 'З доганою або штрафом'],
  ['Študent & Fakulta', 'Student & Faculty', 'Студент та Факультет'],
  ['Blok / Poschodie / Izba', 'Block / Floor / Room', 'Блок / Поверх / Кімната'],
  ['Pôsobenie v ŠD (Rada / Polícia / PC-Klub)', 'Dormitory Role (Council / Police / PC-Club)', 'Роль у гуртожитку (Рада / Поліція / ПК-Клуб)'],
  ['Disciplinárny stav', 'Disciplinary Status', 'Дисциплінарний стан'],
  ['Pokuty (€)', 'Fines (€)', 'Штрафи (€)'],
  ['Akcie Ubytovačky', 'Manager Actions', 'Дії завідувачки'],
  ['Bez funkcie (0 b.)', 'No role (0 pts)', 'Без посади (0 б.)'],
  ['Bez funkcie', 'No role', 'Без посади'],
  ['Študentská rada ŠD (+30 b.)', 'Student Dormitory Council (+30 pts)', 'Студентська рада гуртожитку (+30 б.)'],
  ['Študentská rada ŠD', 'Student Dormitory Council', 'Студентська рада гуртожитку'],
  ['Študentská polícia ŠD (+30 b.)', 'Student Dormitory Police (+30 pts)', 'Студентська поліція гуртожитку (+30 б.)'],
  ['Študentská polícia ŠD', 'Student Dormitory Police', 'Студентська поліція гуртожитку'],
  ['PC-Klub TUKE (Správca siete)', 'PC-Club TUKE (Network Admin)', 'ПК-Клуб TUKE (Адмін мережі)'],
  ['PC-Klub TUKE (+25 b.)', 'PC-Club TUKE (+25 pts)', 'ПК-Клуб TUKE (+25 б.)'],
  ['Bez záznamu (0 b.)', 'Clean record (0 pts)', 'Без записів (0 б.)'],
  ['Bez záznamu', 'Clean record', 'Без записів'],
  ['Pripomenutie ŠD (-15 b.)', 'Dormitory Warning (-15 pts)', 'Попередження від гуртожитку (-15 б.)'],
  ['Písomné napomenutie (-50 b.)', 'Written Reprimand (-50 pts)', 'Письмова догана (-50 б.)'],
  ['Podmienečné vylúčenie (-100 b.)', 'Conditional Expulsion (-100 pts)', 'Умовне виселення (-100 б.)'],
  ['Podmienečné zrušenie ubytovania (-100 b.)', 'Conditional Revocation of Dormitory (-100 pts)', 'Умовне скасування поселення (-100 б.)'],
  ['Detail študenta', 'Student details', 'Деталі студента'],
  ['+ Pokuta 20 €', '+ Fine 20 €', '+ Штраф 20 €'],
  ['Zrušiť pokutu', 'Clear fine', 'Скасувати штраф'],
  ['Pôsobenie v organizáciách ŠD', 'Dormitory Organization Role', 'Роль в організаціях гуртожитку'],
  ['Disciplinárny záznam v ŠD', 'Dormitory Disciplinary Record', 'Дисциплінарний запис у гуртожитку'],
  ['Hľadať meno, AIS číslo, izbu...', 'Search name, AIS ID, room...', 'Пошук імені, номера AIS, кімнати...'],

  // Zápis predmetov (Course Enrollment)
  ['Zvolené predmety', 'Selected Courses', 'Обрані предмети'],
  ['Zápis do rozvrhu', 'Timetable Registration', 'Запис до розкладу'],
  ['Odporúčaný študijný plán', 'Recommended Study Plan', 'Рекомендований навчальний план'],
  ['Online zápis na štúdium', 'Online Study Enrollment', 'Онлайн-запис на навчання'],
  ['Predzápis a zápis Vám umožňuje zapísanie predmetov štúdia, voľbu rozvrhových paraleliek a potvrdenie zápisného listu.', 'Pre-enrollment and enrollment allow you to register courses, choose timetable groups, and confirm your enrollment sheet.', 'Попередній запис та запис дозволяють реєструвати предмети, обирати паралелі розкладу та підтверджувати записний лист.'],
  ['Akceptované kredity:', 'Accepted credits:', 'Акцептовані кредити:'],
  ['Triediť podľa:', 'Sort by:', 'Сортувати за:'],
  ['Podľa typu: P → PV → V', 'By type: Compulsory → Elective → Optional', 'За типом: Обов’язкові (P) → Вибіркові (PV) → Факультативні (V)'],
  ['Podľa typu: V → PV → P', 'By type: Optional → Elective → Compulsory', 'За типом: Факультативні (V) → Вибіркові (PV) → Обов’язкові (P)'],
  ['Podľa názvu (A – Z)', 'By name (A – Z)', 'За назвою (А – Я)'],
  ['Podľa kreditov (zostupne)', 'By credits (descending)', 'За кредитами (спаданням)'],
  ['Zimný semester', 'Winter Semester', 'Зимовий семестр'],
  ['Letný semester', 'Summer Semester', 'Літній семестр'],
  ['Katalóg predmetov dostupných na zápis', 'Catalog of Courses Available for Enrollment', 'Каталог предметів, доступних для запису'],
  ['+ Zapísať predmet', '+ Enroll Course', '+ Записати предмет'],
  ['+ Zapísať z plánu', '+ Enroll from Plan', '+ Записати з плану'],
  ['Zapísaný', 'Enrolled', 'Записано'],
  ['Odhlásiť predmet', 'Unenroll', 'Відписатися'],

  // Rozvrh (Timetable)
  ['Týždenný rozvrh hodín — Kompaktný prehľad bez posúvania (07:30 – 18:00)', 'Weekly Timetable — Compact Full-Width View (07:30 – 18:00)', 'Тижневий розклад занять — Компактний огляд на всю ширину (07:30 – 18:00)'],
  ['Všetky vyučovacie hodiny dňa sú zobrazené v jednom riadku vedľa seba, bez prekrývania a s farebným odlíšením prednášok a cvičení.', 'All classes of each day are displayed in a single row without overlapping, color-coded into lectures and labs.', 'Усі заняття дня відображаються в один рядок без накладання та з кольоровим розділенням лекцій і практикумів.'],
  ['Všetko (Prednášky + Cvičenia)', 'All (Lectures + Labs)', 'Усе (Лекції + Практичні)'],
  ['Len Prednášky', 'Lectures Only', 'Лише Лекції'],
  ['Len Cvičenia', 'Labs / Seminars Only', 'Лише Практичні (Цвічення)'],
  ['PREDNÁŠKA', 'LECTURE', 'ЛЕКЦІЯ'],
  ['CVIČENIE', 'LAB / SEMINAR', 'ПРАКТИЧНЕ (ЦВІЧЕННЯ)'],
  ['Pondelok', 'Monday', 'Понеділок'],
  ['Utorok', 'Tuesday', 'Вівторок'],
  ['Streda', 'Wednesday', 'Середа'],
  ['Štvrtok', 'Thursday', 'Четвер'],
  ['Piatok', 'Friday', 'П’ятниця'],
  ['Export do iCalendar (.ics)', 'Export to iCalendar (.ics)', 'Експорт в iCalendar (.ics)'],

  // Štúdium & Termíny
  ['Prehľad hodnotení a skúšok', 'Grades and Exams Overview', 'Огляд оцінок та іспитів'],
  ['PDF Výpis známok', 'PDF Transcript of Records', 'PDF Виписка оцінок'],
  ['Výsledná známka', 'Final Grade', 'Підсумкова оцінка'],
  ['Odoslať na študijné oddelenie', 'Submit to Study Department', 'Надіслати до навчального відділу'],
  ['Schváliť ZL', 'Approve Sheet', 'Затвердити ЗЛ'],
  ['Vrátiť študentovi', 'Return to Student', 'Повернути студенту'],
  ['Vypísané skúškové termíny (ZS / LS 2026/2027)', 'Published Exam Dates (Winter / Summer 2026/2027)', 'Оголошені екзаменаційні терміни (ЗС / ЛС 2026/2027)'],
  ['Prihlasovanie a odhlasovanie zo skúškových termínov s automatickou kontrolou kapacity miestnosti.', 'Exam registration and deregistration with automatic room capacity checks.', 'Реєстрація та скасування реєстрації на іспити з автоматичною перевіркою місткості аудиторії.'],
  ['Prihlásený na termín', 'Registered for exam', 'Зареєстровано на термін'],
  ['Prihlásiť sa na skúšku', 'Register for exam', 'Записатися на іспит'],
  ['Odhlásiť sa', 'Unregister', 'Виписатися'],
  ['Voľný termín', 'Available slot', 'Вільний термін'],

  // Anketa, Záverečná práca, Tlačové zostavy, E-schránka
  ['Anketa — Hodnotenie kvality výučby', 'Course Evaluation Survey — Teaching Quality', 'Анкета — Оцінювання якості викладання'],
  ['Odoslať anonymný hlas do Ankety', 'Submit anonymous survey vote', 'Надіслати анонімний відгук до Анкети'],
  ['Výsledky študentskej ankety', 'Student Survey Results', 'Результати студентської анкети'],
  ['Evidencia záverečnej práce a kontrola originality (CRZP / Plagoff)', 'Final Thesis Registry & Originality Check (CRZP / Plagoff)', 'Облік кваліфікаційної роботи та перевірка оригінальності (CRZP / Plagoff)'],
  ['Odovzdať do CRZP', 'Submit to CRZP', 'Подати до CRZP'],
  ['Prihlásiť sa na tému', 'Apply for thesis topic', 'Записатися на тему'],
  ['Tlačové zostavy a úradné potvrdenia (MAIS TUKE)', 'Official Reports and Certificates (MAIS TUKE)', 'Друковані звіти та офіційні довідки (MAIS TUKE)'],
  ['Výpis výsledkov štúdia (PDF)', 'Transcript of Records (PDF)', 'Виписка результатів навчання (PDF)'],
  ['Stiahnuť PDF výpis známok', 'Download PDF Transcript', 'Завантажити PDF виписку оцінок'],
  ['Osobný rozvrh hodín (iCalendar .ics)', 'Personal Timetable (iCalendar .ics)', 'Особистий розклад занять (iCalendar .ics)'],
  ['Exportovať rozvrh (.ics)', 'Export Timetable (.ics)', 'Експортувати розклад (.ics)'],
  ['Potvrdenie o návšteve školy', 'Confirmation of Study Certificate', 'Довідка про навчання у ЗВО'],
  ['Vytlačiť potvrdenie o štúdiu', 'Print Study Confirmation', 'Роздрукувати довідку про навчання'],
  ['POTVRDENIE O NÁVŠTEVE VYSOKEJ ŠKOLY (2026/2027)', 'CONFIRMATION OF UNIVERSITY ENROLLMENT (2026/2027)', 'ДОВІДКА ПРО НАВЧАННЯ У ЗАКЛАДІ ВИЩОЇ ОСВІТИ (2026/2027)'],
  ['Elektronická schránka študenta (E-schránka) — Úradné rozhodnutia', 'Student Electronic Mailbox (E-Box) — Official Decisions', 'Електронна скринька студента (E-schránka) — Офіційні рішення'],
  ['Predpisy poplatkov a školného (Financie)', 'Tuition and Fee Assessments (Finance)', 'Нарахування оплат та вартості навчання (Фінанси)'],
  ['Priznané štipendiá (Motivačné / Odborové / Sociálne)', 'Awarded Scholarships (Motivational / Field / Social)', 'Призначені стипендії (Мотиваційні / Галузеві / Соціальні)'],
  ['Uhradiť platobnou bránou (QR / Karta)', 'Pay via Payment Gateway (QR / Card)', 'Сплатити через платіжний шлюз (QR / Картка)'],

  // Môj profil (Osobné nastavenia & Bankové spojenia)
  ['Profil', 'Profile', 'Профіль'],
  ['• Nastavenia (Osobné údaje)', '• Settings (Personal Data)', '• Налаштування (Особисті дані)'],
  ['• Bankové spojenia a kontakty', '• Bank Accounts & Contacts', '• Банківські рахунки та контакти'],
  ['Osobné nastavenia', 'Personal Settings', 'Особисті налаштування'],
  ['Bankové spojenia a úprava kontaktov', 'Bank Connections & Contact Editing', 'Банківські реквізити та редагування контактів'],
  ['Evidencia osobných, identifikačných a študijných údajov v systéme MAIS TUKE (syntetické demo údaje)', 'Registry of personal, identification and study records in MAIS TUKE (synthetic demo data)', 'Облік особистих, ідентифікаційних та навчальних даних у системі MAIS TUKE (синтетичні демо-дані)'],
  ['Upraviť kontakty a IBAN →', 'Edit contacts & IBAN →', 'Редагувати контакти та IBAN →'],
  ['← Späť na prehľad Osobné nastavenia', '← Back to Personal Settings overview', '← Назад до огляду Особистих налаштувань'],
  ['Meno a priezvisko', 'Full Name', 'Ім’я та прізвище'],
  ['Číslo čipovej karty', 'ISIC Chip Card Number', 'Номер чіпової картки ISIC'],
  ['Číslo študenta', 'Student ID Number', 'Номер студента'],
  ['Číslo štúdia', 'Study ID Number', 'Номер навчання'],
  ['Dátum narodenia', 'Date of Birth', 'Дата народження'],
  ['Miesto narodenia', 'Place of Birth', 'Місце народження'],
  ['Rodné číslo', 'Birth Identification Number', 'Персональний ідентифікаційний номер'],
  ['Číslo OP', 'ID Card Number', 'Номер ID-картки'],
  ['Číslo pasu', 'Passport Number', 'Номер паспорта'],
  ['Štátna príslušnosť', 'Citizenship / Nationality', 'Громадянство'],
  ['Slovenská republika', 'Slovak Republic', 'Словацька Республіка'],
  ['Rodinný stav', 'Marital Status', 'Сімейний стан'],
  ['Slobodný', 'Single', 'Неодружений / Незаміжня'],
  ['Zdravotná spôsobilosť', 'Medical Fitness', 'Медична придатність'],
  ['zdravotne spôsobilý', 'medically fit for study', 'медично придатний'],
  ['Trvalé bydlisko', 'Permanent Residence', 'Постійне місце проживання'],
  ['Poštová adresa', 'Postal / Mailing Address', 'Поштова адреса'],
  ['Tel. kontakt', 'Phone Contact', 'Телефонний контакт'],
  ['Email kontakt', 'Email Contact', 'Електронна пошта'],
  ['Bankové spojenie', 'Bank Account', 'Банківський рахунок'],
  ['Súhlas so spracovaním osobných údajov absolventa', 'Consent to processing of alumni personal data', 'Згода на обробку персональних даних випускника'],
  ['Súhlas so zasielaním firemných ponúk', 'Consent to receiving corporate job offers', 'Згода на отримання корпоративних пропозицій'],
  ['Variabilné symboly', 'Variable Symbols (Payment IDs)', 'Варіабельні символи (коди платежів)'],
  ['- platby za ubytovanie', '- dormitory payments', '- оплата за гуртожиток'],
  ['- platby za štúdium', '- tuition / study payments', '- оплата за навчання'],
  ['- ostatné', '- other payments', '- інші платежі'],
  ['Evidencia štatútu študenta / dokladu', 'Student Status / Permit Record', 'Облік статусу студента / документа'],
  ['Číslo rozhodnutia', 'Decision Number', 'Номер рішення'],
  ['Platné od', 'Valid from', 'Дійсне з'],
  ['Platné do', 'Valid until', 'Дійсне до'],
  ['Splnomocnenec študenta (preberanie korešpondencie)', 'Authorized Representative (mail collection)', 'Уповноважена особа студента (отримання кореспонденції)'],
  ['V súčasnosti nemáte v systéme evidovanú informáciu o zákonnom zástupcovi, alebo splnomocnencovi', 'Currently there is no legal representative or proxy registered in the system', 'Наразі в системі немає зареєстрованої інформації про законного представника або уповноважену особу'],
  ['Digitálna fotografia pre preukaz študenta TUKE', 'Digital photo for TUKE Student ID Card', 'Цифрова фотографія для студентського квитка TUKE'],
  ['Upozornenie!', 'Notice!', 'Увага!'],
  ['V prípade nesprávnosti zaevidovaných osobných údajov je potrebné bezodkladne kontaktovať študijné oddelenie fakulty (FEI TUKE) za účelom uskutočnenia nápravy.', 'In case of any discrepancy in your registered personal data, please contact the Faculty Study Department (FEI TUKE) immediately for correction.', 'У разі виявлення неточностей у зареєстрованих персональних даних необхідно негайно звернутися до навчального відділу факультету (FEI TUKE) для виправлення.'],
  ['Uložiť zmeny v profile', 'Save profile changes', 'Зберегти зміни у профілі'],

  // Predmety (Courses)
  ['Aktuálne trendy v informatike a kyberbezpečnosti 1', 'Current Trends in Informatics and Cybersecurity 1', 'Актуальні тренди в інформатиці та кібербезпеці 1'],
  ['Bezpečnosť informačných a komunikačných systémov', 'Security of Information and Communication Systems', 'Безпека інформаційних та комунікаційних систем'],
  ['Diplomový projekt 2', 'Master Thesis Project 2', 'Дипломний проєкт 2'],
  ['Pokročilé inteligentné systémy v informatike', 'Advanced Intelligent Systems in Informatics', 'Прогресивні інтелектуальні системи в інформатиці'],
  ['Pokročilé softvérové inžinierstvo', 'Advanced Software Engineering', 'Прогресивна програмна інженерія'],
  ['Tímový projekt', 'Team Project', 'Командний проєкт'],
  ['Distribuované systémy', 'Distributed Systems', 'Розподілені системи'],
  ['Dátové inžinierstvo', 'Data Engineering', 'Інженерія даних'],
  ['Teória typov', 'Type Theory', 'Теорія типів'],
  ['Anglický jazyk pre inžinierske štúdium', 'English Language for Master Studies', 'Англійська мова для інженерного навчання'],
  ['Cloudové a kontajnerové infraštruktúry', 'Cloud and Container Infrastructures', 'Хмарні та контейнерні інфраструктури'],
  ['Programovanie I', 'Programming I', 'Програмування I'],
  ['Programovanie II', 'Programming II', 'Програмування II'],
  ['Algoritmy a dátové štruktúry', 'Algorithms and Data Structures', 'Алгоритми та структури даних'],
  ['Databázové systémy', 'Database Systems', 'Системи баз даних'],
  ['Aplikovaná kryptografia a blockchain', 'Applied Cryptography and Blockchain', 'Прикладна криптографія та блокчейн'],
  ['Webové technológie a mikroslužby', 'Web Technologies and Microservices', 'Веб-технології та мікросервіси'],

  // Kratšie tokeny a dynamické časti
  ['Zvolené:', 'Selected:', 'Обрано:'],
  ['študentov', 'students', 'студентів'],
  ['študenti', 'students', 'студенти'],
  ['predmetov', 'courses', 'предметів'],
  ['ubytovaní', 'accommodated', 'поселено'],
  ['lôžok', 'beds', 'ліжок'],
  ['poschodie', 'floor', 'поверх'],
  ['posch.', 'fl.', 'пов.'],
  ['Izba č.', 'Room No.', 'Кімната №'],
  ['izba č.', 'room No.', 'кімната №'],
  ['Izba', 'Room', 'Кімната'],
  ['Blok', 'Block', 'Блок'],
  ['Bunka 2+2', 'Suite 2+2', 'Блок-секція 2+2'],
  ['Pokuta:', 'Fine:', 'Штраф:'],
  ['Uhradená', 'Paid', 'Сплачена'],
  ['Neuhradená', 'Unpaid', 'Не сплачена'],
  ['áno', 'yes', 'так'],
  ['nie', 'no', 'ні'],
  ['(Zmeniť)', '(Change)', '(Змінити)'],
  ['Zrušiť', 'Cancel', 'Скасувати'],
];

// Zoradíme od najdlhšieho slovenského kľúča po najkratší
const SORTED_DICTIONARY = [...DICTIONARY].sort((a, b) => b[0].length - a[0].length);

const originalTextNodes = new WeakMap<Node, string>();
const lastTranslatedNodes = new WeakMap<Node, string>();

const originalPlaceholders = new WeakMap<Element, string>();
const lastTranslatedPlaceholders = new WeakMap<Element, string>();

export function translateString(skText: string, lang: PortalLang): string {
  if (lang === 'SK' || !skText || !skText.trim()) return skText;
  const targetIdx = lang === 'EN' ? 1 : 2;
  let result = skText;

  for (const entry of SORTED_DICTIONARY) {
    const sk = entry[0];
    if (result.includes(sk)) {
      result = result.split(sk).join(entry[targetIdx]);
    }
  }
  return result;
}

export function applyDomTranslation(root: HTMLElement | null, lang: PortalLang) {
  if (!root) return;

  // 1. Preklad všetkých textových uzlov
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let currentNode = walker.nextNode();
  while (currentNode) {
    const parentTag = currentNode.parentElement?.tagName;
    if (parentTag !== 'SCRIPT' && parentTag !== 'STYLE') {
      const currentVal = currentNode.nodeValue || '';
      const lastTrans = lastTranslatedNodes.get(currentNode);

      // Ak React práve zmenil textový uzol (alebo ho vidíme prvýkrát), uložíme originálny slovenský text
      if (currentVal !== lastTrans) {
        originalTextNodes.set(currentNode, currentVal);
      }

      const sourceSk = originalTextNodes.get(currentNode) ?? currentVal;
      const nextVal = lang === 'SK' ? sourceSk : translateString(sourceSk, lang);

      if (currentNode.nodeValue !== nextVal) {
        currentNode.nodeValue = nextVal;
      }
      lastTranslatedNodes.set(currentNode, nextVal);
    }
    currentNode = walker.nextNode();
  }

  // 2. Preklad placeholder atribútov
  const inputs = root.querySelectorAll('input[placeholder], textarea[placeholder]');
  inputs.forEach((el) => {
    const currentPh = el.getAttribute('placeholder') || '';
    const lastPh = lastTranslatedPlaceholders.get(el);
    if (currentPh !== lastPh) {
      originalPlaceholders.set(el, currentPh);
    }
    const sourceSkPh = originalPlaceholders.get(el) ?? currentPh;
    const nextPh = lang === 'SK' ? sourceSkPh : translateString(sourceSkPh, lang);
    if (currentPh !== nextPh) {
      el.setAttribute('placeholder', nextPh);
    }
    lastTranslatedPlaceholders.set(el, nextPh);
  });
}
