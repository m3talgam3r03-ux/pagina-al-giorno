"""Dove la raccolta automatica va a cercare. Per allargarla basta aggiungere righe qui."""

AREE = {
    "business": ["vendita", "negoziazione", "marketing", "finanza-personale"],
    "crescita": ["abitudini", "concentrazione", "comunicazione", "gestione-emozioni"],
    "salute": ["sonno", "alimentazione", "stress", "longevita"],
    "sport": ["forza", "resistenza", "mentalita-atleta", "recupero"],
}
AREA_DI = {skill: area for area, elenco in AREE.items() for skill in elenco}

# Canali YouTube ufficiali (id controllati l'8/12/2026). Secondo valore: skill da usare
# quando il titolo non dice nulla; None = si prende solo se il titolo parla di una skill.
CANALI = {
    "UCAuUUnT6oDeKwE6v1NGQxug": ("TED", None),
    "UCsT0YIqwnpJCM-mx7-gSA4Q": ("TEDx", None),
    "UCsooa4yRKGN_zEE8iknghZA": ("TED-Ed", None),
    "UCPmfPl-BsCd3wmE8i45LAoA": ("Simon Sinek", "comunicazione"),
    "UCk2U-Oqn7RXf-ydPqfSxG5g": ("Mel Robbins", "abitudini"),
    "UCJ24N4O0bP7LGLBDvye7oCA": ("Matt D'Avella", "abitudini"),
    "UCIm6PH37h6wUs_q7GR0LNtw": ("Jim Kwik", "concentrazione"),
    "UCk7jHqdlFFDBhC1QIFqi54w": ("Chris Voss", "negoziazione"),
    "UCblfuW_4rakIf2h6aqANefA": ("Red Bull", "mentalita-atleta"),
    "UCJVMrR290HU9pDxaP35u_cg": ("Global Triathlon Network", "resistenza"),
    "UC2D2CMWXMOVWx7giW1n3LIg": ("Huberman Lab", None),
    "UC8kGsMa0LygSX9nkBcBH1Sg": ("Peter Attia", "longevita"),
    "UCbmNph6atAoGfqLoCL_duAg": ("Talks at Google", None),
    "UCGwuxdEeCf0TIA2RbPOj-8g": ("Stanford GSB", None),
    "UCWo4IA01TXzBeGJJKWHOG9g": ("Harvard Business Review", None),
    "UCVeuau7DLrg7zlAjxxDbdww": ("HubSpot Marketing", "marketing"),
    "UC-b3c7kxa5vU-bnmaROgvog": ("The Futur", None),
}

# Titoli da non prendere: puntate lunghe, domande e risposte, doping, soldi facili.
TITOLI_NO = (r"TRT|testosteron|\bPEDs?\b|steroid|preview|Q&A|\bAMA\b|\bradio\b|bitcoin|crypto|\$\s?\d"
             r"|make money|passive income|^\s*#?\d{2,4}\s*[\u2012\u2013\u2014-]|\bEp(?:isode)?\.?\s*\d")

# Citazioni solo di persone vere e note: le pagine a tema contengono anche personaggi di fumetti e serie.
AUTORI = {a.strip() for a in """
Seneca; Marco Aurelio; Epitteto; Aristotele; Platone; Socrate; Cicerone; Plutarco; Epicuro; Orazio; Ovidio;
Confucio; Lao Tse; Buddha; Sun Tzu; Michel de Montaigne; Francesco Bacone; Blaise Pascal; Voltaire;
Benjamin Franklin; Samuel Johnson; Johann Wolfgang von Goethe; Arthur Schopenhauer; Friedrich Nietzsche;
Ralph Waldo Emerson; Henry David Thoreau; Mark Twain; Oscar Wilde; Victor Hugo; Lev Tolstoj;
Giacomo Leopardi; Alessandro Manzoni; Leonardo da Vinci; Niccolò Machiavelli; Francesco Guicciardini;
François de La Rochefoucauld; Jean de La Bruyère; Luc de Clapiers de Vauvenargues; Joseph Joubert;
William Shakespeare; George Bernard Shaw; Albert Einstein; Marie Curie; Winston Churchill;
Theodore Roosevelt; Franklin Delano Roosevelt; Eleanor Roosevelt; Abraham Lincoln; John Fitzgerald Kennedy;
Mahatma Gandhi; Nelson Mandela; Martin Luther King; Madre Teresa di Calcutta; Dalai Lama; Rita Levi-Montalcini;
Margherita Hack; Primo Levi; Cesare Pavese; Italo Calvino; Umberto Eco; Alda Merini; Luciano De Crescenzo;
Enzo Biagi; Indro Montanelli; Antoine de Saint-Exupéry; Albert Camus; Hermann Hesse; Kahlil Gibran;
Paulo Coelho; Carl Gustav Jung; Sigmund Freud; Viktor Frankl; Erich Fromm; William James; John Dewey;
Bertrand Russell; José Ortega y Gasset; Maria Montessori; Helen Keller; Maya Angelou; Virginia Woolf;
Peter Drucker; Dale Carnegie; Napoleon Hill; Stephen Covey; Zig Ziglar; Henry Ford; Thomas Edison;
Andrew Carnegie; John Davison Rockefeller; Warren Buffett; Charlie Munger; Bill Gates; Steve Jobs;
Adriano Olivetti; David Ogilvy; Philip Kotler; Seth Godin; Michael Jordan; Muhammad Ali; Kobe Bryant;
Julio Velasco; Pietro Mennea; Alex Zanardi; Bebe Vio; Roger Federer; Rafael Nadal; Usain Bolt; Pelé;
Johan Cruijff; Arrigo Sacchi; Vince Lombardi; John Wooden; Pierre de Coubertin; Emil Zátopek;
Reinhold Messner; Walter Bonatti; Ayrton Senna; Valentina Vezzali; Federica Pellegrini; Jury Chechi;
Roberto Baggio; Alessandro Del Piero; Kílian Jornet i Burgada; Haruki Murakami; Ippocrate; Anthelme Brillat-Savarin
""".split(";")}

PAROLE = {
    "vendita": r"sales|selling|salespeople|vendit|vendere",
    "negoziazione": r"negotiat\w*|negozia\w*|bargain\w*",
    "marketing": r"marketing|brands?|branding|advertis\w*|pubblicit\w*",
    "finanza-personale": r"money|invest\w*|saving|retirement|personal finance|soldi|risparmi\w*",
    "abitudini": r"habits?|routines?|procrastinat\w*|abitudin\w*|discipline",
    "concentrazione": r"focus|attention|distract\w*|deep work|concentra\w*",
    "comunicazione": r"communicat\w*|conversations?|public speaking|listening|speak\w*|comunica\w*",
    "gestione-emozioni": r"emotions?|emotional|anger|feelings|resilien\w*|emozion\w*",
    "sonno": r"sleep\w*|insomnia|circadian|sonno|dormire",
    "alimentazione": r"nutrition|diet|food|eating|protein|alimenta\w*",
    "stress": r"stress\w*|anxiety|burnout|ansia",
    "longevita": r"longevity|aging|ageing|lifespan|healthspan|longevit\w*",
    "forza": r"strength|squat|deadlift|muscle\w*|lifting|hypertrophy",
    "resistenza": r"running|marathon|endurance|cycling|triathlon|vo2",
    "mentalita-atleta": r"athletes?|olympic|champions?|sports? psychology|mental toughness",
    "recupero": r"recovery|rest day|injur\w*|rehab\w*|overtraining",
}

# Pagine a tema di it.wikiquote
TEMI = {
    "vendita": ["Vendita", "Commercio", "Cliente"],
    "negoziazione": ["Compromesso", "Accordo"],
    "marketing": ["Pubblicità", "Reputazione"],
    "finanza-personale": ["Denaro", "Risparmio", "Ricchezza", "Debito"],
    "abitudini": ["Abitudine", "Disciplina", "Costanza", "Perseveranza"],
    "concentrazione": ["Attenzione"],
    "comunicazione": ["Parola", "Dialogo", "Ascolto", "Comunicazione"],
    "gestione-emozioni": ["Emozione", "Ira", "Paura", "Serenità"],
    "sonno": ["Sonno"],
    "alimentazione": ["Alimentazione", "Cibo", "Cucina"],
    "stress": ["Calma", "Ansia", "Pazienza"],
    "longevita": ["Vecchiaia", "Salute", "Giovinezza"],
    "forza": ["Forza", "Coraggio", "Volontà"],
    "resistenza": ["Corsa", "Fatica", "Tenacia"],
    "mentalita-atleta": ["Sport", "Vittoria", "Sconfitta", "Allenamento"],
    "recupero": ["Riposo", "Ozio", "Guarigione"],
}

# Argomenti di Open Library per i libri
ARGOMENTI = {
    "vendita": ["selling", "sales management"],
    "negoziazione": ["negotiation", "negotiation in business"],
    "marketing": ["marketing", "branding"],
    "finanza-personale": ["personal finance", "investments"],
    "abitudini": ["habit", "self-control"],
    "concentrazione": ["attention", "time management"],
    "comunicazione": ["interpersonal communication", "public speaking"],
    "gestione-emozioni": ["emotions", "emotional intelligence"],
    "sonno": ["sleep", "insomnia"],
    "alimentazione": ["nutrition", "diet"],
    "stress": ["stress management", "anxiety"],
    "longevita": ["longevity", "aging"],
    "forza": ["weight training", "bodybuilding"],
    "resistenza": ["running", "endurance sports"],
    "mentalita-atleta": ["sports psychology", "athletes psychology"],
    "recupero": ["sports injuries", "stretching exercises"],
}
