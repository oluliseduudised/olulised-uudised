# olulised-uudised
TI abil koostatud hariduslik uudisteülevaade

Arendusharu eelvaates loob `python3 scripts/prepare_editions.py` Doti failist
`news/reports.json` avalehe nädalavaliku ja nädalakokkuvõtete failid. Käivita
see pärast lähteandmete muutmist. Avaldamisele üleminekul tuleb käsk ühendada
saidi automaatse koostamisega, et kõik failid avaldataks samast versioonist.
Valikulise `weeks` loendi kirje sisaldab nädala esmaspäeva väljal `date`,
soovi korral pealkirja `title` ja päevauudistega samas vormingus lugusid `stories`.
