-- CARDLENGUAJE: Copia completa de base de datos PostgreSQL (esquema + 111 verbos)
-- Importar con: psql -U cardlenguaje -d cardlenguaje -f database/cardlenguaje_dump.sql

CREATE TABLE IF NOT EXISTS cards (
    id BIGSERIAL PRIMARY KEY,
    present_form TEXT NOT NULL,
    past_form TEXT NOT NULL,
    present_perfect_form TEXT NOT NULL DEFAULT '',
    translation TEXT NOT NULL,
    verb_type VARCHAR(32) NOT NULL DEFAULT 'irregular',
    pattern TEXT NOT NULL DEFAULT '',
    ed_sound VARCHAR(16) NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '',
    example_text TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT '',
    status VARCHAR(32) NOT NULL DEFAULT 'En repaso',
    times_reviewed INTEGER NOT NULL DEFAULT 0,
    times_correct INTEGER NOT NULL DEFAULT 0,
    last_reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cards_verb_type ON cards (verb_type);
CREATE INDEX IF NOT EXISTS idx_cards_status ON cards (status);

-- CARDLENGUAJE: Seed inicial con los 111 verbos (72 irregulares + 39 regulares)
-- Todos los verbos inician sin dominar ('En repaso') y con su imagen, ejemplo y presente perfecto listos para entrenar.

BEGIN;

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Cost', 'Cost', 'Have cost', 'Costar', 'irregular', 'Invariable', '', 'Misma forma en presente y pasado', 'This jacket cost twenty dollars yesterday.', '/verbs/cost.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Cost'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Cut', 'Cut', 'Have cut', 'Cortar', 'irregular', 'Invariable', '', 'Suena /kʌt/; invariable', 'I cut the bread before breakfast.', '/verbs/cut.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Cut'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Put', 'Put', 'Have put', 'Poner', 'irregular', 'Invariable', '', 'Suena /pʊt/; invariable', 'She put the keys on the table.', '/verbs/put.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Put'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Read', 'Read', 'Have read', 'Leer', 'irregular', 'Invariable', '', 'En pasado suena /red/ (como el color rojo)', 'I read an interesting book last night.', '/verbs/read.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Read'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Bring', 'Brought', 'Have brought', 'Traer', 'irregular', 'Sonido -ought/-aught', '', 'gh muda; suena /brɔːt/', 'He brought coffee for everyone.', '/verbs/bring.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Bring'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Buy', 'Bought', 'Have bought', 'Comprar', 'irregular', 'Sonido -ought/-aught', '', 'gh muda; suena /bɔːt/', 'I bought a new jacket at the mall.', '/verbs/buy.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Buy'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Fight', 'Fought', 'Have fought', 'Pelear / Luchar', 'irregular', 'Sonido -ought/-aught', '', 'gh muda; suena /fɔːt/', 'They fought for their team until the end.', '/verbs/fight.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Fight'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Think', 'Thought', 'Have thought', 'Pensar', 'irregular', 'Sonido -ought/-aught', '', 'gh muda; usar con ''about'' (no ''in'')', 'I thought about you yesterday.', '/verbs/think.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Think'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Catch', 'Caught', 'Have caught', 'Atrapar', 'irregular', 'Sonido -ought/-aught', '', 'gh muda; suena /kɔːt/', 'She caught the ball with one hand.', '/verbs/catch.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Catch'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Teach', 'Taught', 'Have taught', 'Enseñar', 'irregular', 'Sonido -ought/-aught', '', 'gh muda; suena /tɔːt/', 'My teacher taught us irregular verbs.', '/verbs/teach.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Teach'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Build', 'Built', 'Have built', 'Construir', 'irregular', 'Cambio a -t', '', 'u muda; suena /bɪlt/', 'They built a small house near the river.', '/verbs/build.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Build'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Burn', 'Burnt', 'Have burnt', 'Quemar', 'irregular', 'Cambio a -t', '', 'También existe ''burned'' (US)', 'I accidentally burnt the toast this morning.', '/verbs/burn.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Burn'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Feel', 'Felt', 'Have felt', 'Sentir', 'irregular', 'Cambio a -t', '', 'Vocal corta /felt/', 'We felt very happy after the class.', '/verbs/feel.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Feel'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Learn', 'Learnt', 'Have learnt', 'Aprender', 'irregular', 'Cambio a -t', '', 'También existe ''learned'' (US)', 'I learnt many new English verbs this week.', '/verbs/learn.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Learn'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Leave', 'Left', 'Have left', 'Dejar / Irse / Salir', 'irregular', 'Cambio a -t', '', 'Sin ''of'' (ej. left the supermarket)', 'We left the supermarket at eight.', '/verbs/leave.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Leave'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Lose', 'Lost', 'Have lost', 'Perder', 'irregular', 'Cambio a -t', '', 'Suena /lɔːst/', 'He lost his wallet on the bus.', '/verbs/lose.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Lose'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Sleep', 'Slept', 'Have slept', 'Dormir', 'irregular', 'Cambio a -t', '', 'Vocal corta /slept/', 'I slept eight hours last night.', '/verbs/sleep.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Sleep'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Spend', 'Spent', 'Have spent', 'Gastar / Pasar tiempo', 'irregular', 'Cambio a -t', '', 'Para dinero y tiempo', 'We spent a long time at the beach.', '/verbs/spend.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Spend'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Break', 'Broke', 'Have broken', 'Romper', 'irregular', 'Vocal O / -ew', '', 'Suena /broʊk/', 'He broke his phone screen yesterday.', '/verbs/break.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Break'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Choose', 'Chose', 'Have chosen', 'Elegir', 'irregular', 'Vocal O / -ew', '', 'Pasado con una sola ''o''', 'She chose the blue dress for the party.', '/verbs/choose.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Choose'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Freeze', 'Froze', 'Have frozen', 'Congelar', 'irregular', 'Vocal O / -ew', '', 'Corregido de la ficha Smart (no ''Freezed'')', 'The water froze during the cold night.', '/verbs/freeze.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Freeze'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Speak', 'Spoke', 'Have spoken', 'Hablar', 'irregular', 'Vocal O / -ew', '', 'Suena /spoʊk/', 'I spoke English with my friend today.', '/verbs/speak.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Speak'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Fly', 'Flew', 'Have flown', 'Volar', 'irregular', 'Vocal O / -ew', '', 'Pasado suena /fluː/', 'The bird flew over the tall trees.', '/verbs/fly.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Fly'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Know', 'Knew', 'Have known', 'Saber / Conocer', 'irregular', 'Vocal O / -ew', '', 'k muda (/nuː/)', 'I knew the answer to that question.', '/verbs/know.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Know'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Begin', 'Began', 'Have begun', 'Empezar / Comenzar', 'irregular', 'Cambio a vocal A', '', 'No confundir con ''come'' (venir)', 'The movie began at seven o’clock.', '/verbs/begin.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Begin'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Drink', 'Drank', 'Have drunk', 'Beber', 'irregular', 'Cambio a vocal A', '', 'Cambio i → a en pasado', 'I drank a lot of hot coffee this morning.', '/verbs/drink.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Drink'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Sing', 'Sang', 'Have sung', 'Cantar', 'irregular', 'Cambio a vocal A', '', 'Cambio i → a en pasado', 'She sang her favorite song at the party.', '/verbs/sing.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Sing'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Run', 'Ran', 'Have run', 'Correr', 'irregular', 'Cambio a vocal A', '', 'No usar ''was run''; usar ''ran''', 'I ran five kilometers in the park.', '/verbs/run.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Run'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Come', 'Came', 'Have come', 'Venir', 'irregular', 'Cambio a vocal A', '', 'Cambio o → a en pasado', 'My friends came to my house yesterday.', '/verbs/come.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Come'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Give', 'Gave', 'Have given', 'Dar', 'irregular', 'Cambio a vocal A', '', 'Indicar a quién: gave me / gave him', 'She gave me a nice birthday gift.', '/verbs/give.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Give'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Have', 'Had', 'Have had', 'Tener', 'irregular', 'Terminación en -d', '', 'Pasado simple: had para todos los sujetos', 'We had a great time at the restaurant.', '/verbs/have.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Have'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Hear', 'Heard', 'Have heard', 'Oír / Escuchar', 'irregular', 'Terminación en -d', '', 'Suena /hɜːrd/ (parecido a ''jerd'')', 'I heard a strange noise outside.', '/verbs/hear.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Hear'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Make', 'Made', 'Have made', 'Hacer / Fabricar', 'irregular', 'Terminación en -d', '', 'Crear o producir algo', 'She made dinner for the whole family.', '/verbs/make.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Make'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Pay', 'Paid', 'Have paid', 'Pagar', 'irregular', 'Terminación en -d', '', 'Suena /peɪd/; usar ''pay for'' + objeto', 'I paid for the coffee and the bread.', '/verbs/pay.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Pay'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Say', 'Said', 'Have said', 'Decir', 'irregular', 'Terminación en -d', '', 'Suena /sed/ (nunca ''seid''); no confundir con ''saw''', 'He said hello when he arrived.', '/verbs/say.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Say'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Show', 'Showed', 'Have shown', 'Mostrar', 'irregular', 'Terminación en -d', '', 'Pasado regular en -ed', 'They showed me their new photos.', '/verbs/show.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Show'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Drive', 'Drove', 'Have driven', 'Conducir / Manejar', 'irregular', 'Vocal O / OO', '', 'Suena /droʊv/', 'He drove his car to the office.', '/verbs/drive.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Drive'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Forget', 'Forgot', 'Have forgotten', 'Olvidar', 'irregular', 'Vocal O / OO', '', 'Cambio e → o en pasado', 'I forgot my umbrella at home.', '/verbs/forget.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Forget'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Win', 'Won', 'Have won', 'Ganar', 'irregular', 'Vocal O / OO', '', 'Suena /wʌn/ (igual que el número ''one'')', 'Our team won the match on Sunday.', '/verbs/win.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Win'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Take', 'Took', 'Have taken', 'Tomar / Llevar', 'irregular', 'Vocal O / OO', '', 'Suena /tʊk/', 'She took the train to work.', '/verbs/take.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Take'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Understand', 'Understood', 'Have understood', 'Entender', 'irregular', 'Vocal O / OO', '', 'Rima con ''good'' (/stʊd/)', 'I understood every word you said.', '/verbs/understand.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Understand'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Be', 'Was / Were', 'Have been', 'Ser / Estar', 'irregular', 'Alta frecuencia', '', 'Nunca usa ''did'' ni ''didn''t''', 'We were at home yesterday evening.', '/verbs/be.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Be'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Can', 'Could', 'Have been able to', 'Poder', 'irregular', 'Alta frecuencia', '', 'l muda (/kʊd/); verbo limpio sin ''to''', 'I could swim when I was six.', '/verbs/can.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Can'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Do', 'Did', 'Have done', 'Hacer', 'irregular', 'Alta frecuencia', '', 'Auxiliar de preguntas y negaciones en pasado', 'I did my English homework last night.', '/verbs/do.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Do'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Go', 'Went', 'Have gone', 'Ir', 'irregular', 'Alta frecuencia', '', 'Go to + lugar, pero ''went home'' sin ''to''', 'We went home late after the party.', '/verbs/go.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Go'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Eat', 'Ate', 'Have eaten', 'Comer', 'irregular', 'Alta frecuencia', '', 'En US suena /eɪt/ (igual que ''eight'')', 'They ate pizza with their friends.', '/verbs/eat.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Eat'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'See', 'Saw', 'Have seen', 'Ver', 'irregular', 'Alta frecuencia', '', 'Suena /sɔː/ (w muda); no confundir con ''said''', 'I saw a great movie last weekend.', '/verbs/see.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('See'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Fall', 'Fell', 'Have fallen', 'Caer', 'irregular', 'Alta frecuencia', '', 'Ej. He fell to the floor', 'He fell to the floor during the game.', '/verbs/fall.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Fall'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Keep', 'Kept', 'Have kept', 'Guardar / Mantener', 'irregular', 'Cambio a -t / E corta', '', 'Siempre con objeto: kept it', 'I kept it inside my backpack.', '/verbs/keep.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Keep'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Mean', 'Meant', 'Have meant', 'Significar / Querer decir', 'irregular', 'Cambio a -t / E corta', '', 'Suena /ment/ (vocal corta, no ''mint'')', 'I meant to call you earlier today.', '/verbs/mean.jpg', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Mean'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Meet', 'Met', 'Have met', 'Conocer / Reunirse', 'irregular', 'Cambio a -t / E corta', '', 'Sin ''to'' antes de persona (met your brother)', 'I met your brother at the mall.', '/verbs/meet.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Meet'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Send', 'Sent', 'Have sent', 'Enviar', 'irregular', 'Cambio a -t / E corta', '', 'Cambio d → t', 'She sent me a message this morning.', '/verbs/send.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Send'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Lend', 'Lent', 'Have lent', 'Prestar', 'irregular', 'Cambio a -t / E corta', '', 'Cambio d → t', 'He lent me his notebook for class.', '/verbs/lend.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Lend'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Feed', 'Fed', 'Have fed', 'Alimentar', 'irregular', 'Cambio a -t / E corta', '', 'Doble ''e'' pasa a una ''e'' corta', 'I fed my dog before leaving home.', '/verbs/feed.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Feed'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Find', 'Found', 'Have found', 'Encontrar', 'irregular', 'Pasado = Participio', '', 'Suena /faʊnd/; con ''did'' vuelve a ''find''', 'Where did you find those keys? I found them here.', '/verbs/find.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Find'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Hold', 'Held', 'Have held', 'Sostener / Sujetar', 'irregular', 'Pasado = Participio', '', 'Cuidado: no dejar en ''hold'' al hablar en pasado', 'She held the door open for me.', '/verbs/hold.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Hold'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Sell', 'Sold', 'Have sold', 'Vender', 'irregular', 'Pasado = Participio', '', 'Siempre con objeto: sold it to me', 'He sold his old bike to a neighbor.', '/verbs/sell.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Sell'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Tell', 'Told', 'Have told', 'Contar / Decir (a alguien)', 'irregular', 'Pasado = Participio', '', 'Siempre con persona sin ''to'' (told me)', 'She told me a funny story yesterday.', '/verbs/tell.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Tell'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Sit', 'Sat', 'Have sat', 'Sentarse', 'irregular', 'Pasado = Participio', '', 'Ej. sat on the floor / on the sand', 'We sat on the sand and watched the sea.', '/verbs/sit.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Sit'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Stand', 'Stood', 'Have stood', 'Estar / Ponerse de pie', 'irregular', 'Pasado = Participio', '', 'Suena /stʊd/ (rima con ''good'')', 'Everyone stood up when the music started.', '/verbs/stand.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Stand'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Draw', 'Drew', 'Have drawn', 'Dibujar', 'irregular', 'Cambio a -ew / O', '', 'Termina en sonido largo /uː/ (/druː/)', 'She drew a map to help us.', '/verbs/draw.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Draw'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Grow', 'Grew', 'Have grown', 'Crecer / Cultivar', 'irregular', 'Cambio a -ew / O', '', 'Suena /ɡruː/', 'They grew fresh tomatoes in their garden.', '/verbs/grow.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Grow'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Throw', 'Threw', 'Have thrown', 'Lanzar / Tirar', 'irregular', 'Cambio a -ew / O', '', 'Suena /θruː/; usar con objeto (threw it into)', 'I threw the ball into the water.', '/verbs/throw.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Throw'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Steal', 'Stole', 'Have stolen', 'Robar', 'irregular', 'Cambio a -ew / O', '', 'Sin auxiliar va ''stole''', 'Someone stole my backpack on the train.', '/verbs/steal.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Steal'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Wake (up)', 'Woke (up)', 'Have woken (up)', 'Despertar(se)', 'irregular', 'Cambio a -ew / O', '', 'Frase verbal: woke up early', 'I woke up early to practice English.', '/verbs/wake-up.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Wake (up)'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Wear', 'Wore', 'Have worn', 'Usar / Llevar puesto (ropa)', 'irregular', 'Cambio a -ew / O', '', 'Suena /wɔːr/ (igual que ''war''); para ropa, no ''use''', 'She wore a warm jacket yesterday.', '/verbs/wear.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Wear'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Get', 'Got', 'Have gotten / got', 'Conseguir / Obtener / Llegar', 'irregular', 'Alta frecuencia / Acción', '', 'Muy versátil en inglés diario', 'I got a hot coffee before work.', '/verbs/get.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Get'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Write', 'Wrote', 'Have written', 'Escribir', 'irregular', 'Alta frecuencia / Acción', '', 'w muda (/roʊt/)', 'I wrote five sentences in English today.', '/verbs/write.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Write'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Ride', 'Rode', 'Have ridden', 'Montar (bici, moto, tabla)', 'irregular', 'Alta frecuencia / Acción', '', 'Ej. rode his bike / rode a surfboard', 'He rode his bike along the park.', '/verbs/ride.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Ride'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Swim', 'Swam', 'Have swum', 'Nadar', 'irregular', 'Alta frecuencia / Acción', '', 'Cambio i → a; usar ''in the river / water''', 'They swam very well in the river.', '/verbs/swim.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Swim'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Hide', 'Hid', 'Have hidden', 'Esconder(se)', 'irregular', 'Alta frecuencia / Acción', '', 'Vocal corta /hɪd/; ''hide from'' alguien', 'The fish hid from me behind the rocks.', '/verbs/hide.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Hide'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Hit', 'Hit', 'Have hit', 'Golpear', 'irregular', 'Alta frecuencia / Acción', '', 'Invariable en presente y pasado', 'The ball hit the window softly.', '/verbs/hit.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Hit'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Behave', 'Behaved', 'Have behaved', 'Comportarse / Portarse', 'regular', 'Termina en -e (+d)', '/d/', 'Usar con adverbios: behaved badly / well', 'The kids behaved very well at dinner.', '/verbs/behave.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Behave'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Close', 'Closed', 'Have closed', 'Cerrar', 'regular', 'Termina en -e (+d)', '/d/', 'Suena /kloʊzd/', 'Please close the door. I closed it already.', '/verbs/close.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Close'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Compare', 'Compared', 'Have compared', 'Comparar', 'regular', 'Termina en -e (+d)', '/d/', 'Ej. compared A to B', 'We compared the two prices before buying.', '/verbs/compare.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Compare'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Compete', 'Competed', 'Have competed', 'Competir', 'regular', 'Termina en -e (+d)', '/ɪd/', 'Termina en sonido /t/ → sílaba extra', 'She competed in the swimming race.', '/verbs/compete.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Compete'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Die', 'Died', 'Have died', 'Morir', 'regular', 'Termina en -e (+d)', '/d/', 'Verbo de acción (adjetivo = dead)', 'The old plant died because it needed water.', '/verbs/die.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Die'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Disagree', 'Disagreed', 'Have disagreed', 'No estar de acuerdo', 'regular', 'Termina en -e (+d)', '/d/', 'Ya es negativo (no ''didn''t disagree''); usa ''with''', 'I disagreed with his plan at the meeting.', '/verbs/disagree.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Disagree'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Eliminate', 'Eliminated', 'Have eliminated', 'Eliminar', 'regular', 'Termina en -e (+d)', '/ɪd/', 'Sílaba extra al final (-tid)', 'We eliminated all the spelling mistakes.', '/verbs/eliminate.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Eliminate'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Imagine', 'Imagined', 'Have imagined', 'Imaginar', 'regular', 'Termina en -e (+d)', '/d/', 'Requiere objeto si se refiere a algo (imagined it)', 'I imagined a quiet house near the sea.', '/verbs/imagine.jpg', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Imagine'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Invite', 'Invited', 'Have invited', 'Invitar (a eventos/lugares)', 'regular', 'Termina en -e (+d)', '/ɪd/', 'Para comida/bebida se suele usar ''offer''', 'They invited us to their birthday party.', '/verbs/invite.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Invite'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Love', 'Loved', 'Have loved', 'Amar / Encantar', 'regular', 'Termina en -e (+d)', '/d/', '1 sílaba (/lʌvd/)', 'We loved the movie we saw last night.', '/verbs/love.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Love'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Manage', 'Managed', 'Have managed', 'Lograr / Administrar', 'regular', 'Termina en -e (+d)', '/d/', 'Ej. managed to call', 'She managed to finish the project on time.', '/verbs/manage.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Manage'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Name', 'Named', 'Have named', 'Nombrar / Llamar', 'regular', 'Termina en -e (+d)', '/d/', '1 sílaba (/neɪmd/)', 'They named their new puppy Max.', '/verbs/name.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Name'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Organize', 'Organized', 'Have organized', 'Organizar', 'regular', 'Termina en -e (+d)', '/d/', 'Suena /ˈɔːrɡənaɪzd/', 'Last night, I organized my study notes.', '/verbs/organize.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Organize'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Persuade', 'Persuaded', 'Have persuaded', 'Persuadir / Convencer', 'regular', 'Termina en -e (+d)', '/ɪd/', 'Sin ''to'' antes de persona: persuaded the boss to...', 'She persuaded the boss to approve the idea.', '/verbs/persuade.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Persuade'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Underline', 'Underlined', 'Have underlined', 'Subrayar', 'regular', 'Termina en -e (+d)', '/d/', 'Usar con objeto (underlined the words)', 'I underlined the new verbs in my notebook.', '/verbs/underline.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Underline'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Dry', 'Dried', 'Have dried', 'Secar', 'regular', 'Consonante + y (-ied)', '/d/', 'Cambia ''y'' por ''ied''', 'I dried my hands with a clean towel.', '/verbs/dry.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Dry'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Fry', 'Fried', 'Have fried', 'Freír', 'regular', 'Consonante + y (-ied)', '/d/', 'Cambia ''y'' por ''ied''', 'He fried two eggs for breakfast.', '/verbs/fry.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Fry'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Identify', 'Identified', 'Have identified', 'Identificar', 'regular', 'Consonante + y (-ied)', '/d/', 'Cambia ''y'' por ''ied''', 'We identified the irregular verbs quickly.', '/verbs/identify.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Identify'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Shop', 'Shopped', 'Have shopped', 'Ir de compras / Comprar', 'regular', 'Duplica consonante', '/t/', 'Duplica ''p''; suena seca /ʃɑːpt/; usar ''shop for''', 'We shopped for clothes at the mall.', '/verbs/shop.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Shop'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Accept', 'Accepted', 'Have accepted', 'Aceptar', 'regular', 'Directo (+ed)', '/ɪd/', 'Termina en /t/ → sílaba extra', 'She accepted the invitation with a smile.', '/verbs/accept.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Accept'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Dress', 'Dressed', 'Have dressed', 'Vestir(se)', 'regular', 'Directo (+ed)', '/t/', '1 sílaba seca (/drest/)', 'He dressed quickly before the meeting.', '/verbs/dress.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Dress'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'End', 'Ended', 'Have ended', 'Terminar / Finalizar', 'regular', 'Directo (+ed)', '/ɪd/', 'Termina en /d/ → sílaba extra', 'The concert ended at midnight.', '/verbs/end.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('End'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Enjoy', 'Enjoyed', 'Have enjoyed', 'Disfrutar', 'regular', 'Directo (+ed)', '/d/', 'Conserva ''y'' (vocal antes); NUNCA lleva ''with''', 'I enjoyed the English class very much.', '/verbs/enjoy.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Enjoy'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Fix', 'Fixed', 'Have fixed', 'Arreglar / Reparar', 'regular', 'Directo (+ed)', '/t/', 'Nunca duplica la ''x''; suena /fɪkst/', 'My dad fixed the broken chair.', '/verbs/fix.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Fix'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Follow', 'Followed', 'Have followed', 'Seguir', 'regular', 'Directo (+ed)', '/d/', 'Suena /ˈfɑːloʊd/', 'We followed the instructions step by step.', '/verbs/follow.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Follow'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Greet', 'Greeted', 'Have greeted', 'Saludar', 'regular', 'Directo (+ed)', '/ɪd/', 'Sin ''to'' antes de persona (greeted me)', 'She greeted me warmly at the door.', '/verbs/greet.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Greet'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Guess', 'Guessed', 'Have guessed', 'Adivinar', 'regular', 'Directo (+ed)', '/t/', '1 sílaba seca (/ɡest/)', 'I guessed the right answer on my first try.', '/verbs/guess.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Guess'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Jump', 'Jumped', 'Have jumped', 'Saltar', 'regular', 'Directo (+ed)', '/t/', '1 sílaba seca (/dʒʌmpt/)', 'The cat jumped onto the sofa.', '/verbs/jump.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Jump'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Knock', 'Knocked', 'Have knocked', 'Tocar / Golpear (puerta)', 'regular', 'Directo (+ed)', '/t/', 'k muda (/nɑːkt/); usar ''knock on the door''', 'He knocked on the door twice.', '/verbs/knock.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Knock'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Mark', 'Marked', 'Have marked', 'Marcar', 'regular', 'Directo (+ed)', '/t/', '1 sílaba seca (/mɑːrkt/)', 'The teacher marked all the correct answers.', '/verbs/mark.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Mark'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Need', 'Needed', 'Have needed', 'Necesitar', 'regular', 'Directo (+ed)', '/ɪd/', 'Termina en /d/ → sílaba extra', 'I needed a break after studying.', '/verbs/need.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Need'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Open', 'Opened', 'Have opened', 'Abrir', 'regular', 'Directo (+ed)', '/d/', 'No duplica ''n''; requiere objeto (open it)', 'She opened the window for fresh air.', '/verbs/open.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Open'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Order', 'Ordered', 'Have ordered', 'Ordenar / Pedir', 'regular', 'Directo (+ed)', '/d/', 'Ej. ordered food / ordered someone to...', 'We ordered two coffees and a sandwich.', '/verbs/order.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Order'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Paint', 'Painted', 'Have painted', 'Pintar', 'regular', 'Directo (+ed)', '/ɪd/', 'Termina en /t/ → sílaba extra', 'They painted the wall bright white.', '/verbs/paint.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Paint'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Pass', 'Passed', 'Have passed', 'Pasar / Aprobar', 'regular', 'Directo (+ed)', '/t/', '1 sílaba seca (/pæst/); ''pass away'' = fallecer', 'I passed my English exam!', '/verbs/pass.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Pass'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Perform', 'Performed', 'Have performed', 'Actuar / Desempeñar', 'regular', 'Directo (+ed)', '/d/', 'Corregido de la ficha Smart (no ''Performd'')', 'The band performed live on Saturday.', '/verbs/perform.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Perform'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Protect', 'Protected', 'Have protected', 'Proteger', 'regular', 'Directo (+ed)', '/ɪd/', 'Sin ''to'' antes de persona (protected the girl)', 'The umbrella protected us from the rain.', '/verbs/protect.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Protect'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Review', 'Reviewed', 'Have reviewed', 'Revisar / Repasar', 'regular', 'Directo (+ed)', '/d/', 'No confundir con ''revise'' (corregir texto)', 'I reviewed all my verbs before the test.', '/verbs/review.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Review'));

INSERT INTO cards (present_form, past_form, present_perfect_form, translation, verb_type, pattern, ed_sound, note, example_text, image_url, status)
SELECT 'Want', 'Wanted', 'Have wanted', 'Querer', 'regular', 'Directo (+ed)', '/ɪd/', 'Lleva ''to'' antes de otro verbo (wanted to buy)', 'I wanted to buy a new book yesterday.', '/verbs/want.png', 'En repaso'
WHERE NOT EXISTS (SELECT 1 FROM cards WHERE LOWER(present_form) = LOWER('Want'));

COMMIT;
