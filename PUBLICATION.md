# Avaldamise leping

Dot muudab pärast portaali käivitamist ainult `news/reports.json` faili avaldamisharus `website-v1`. Loe alati värskeim fail enne muutmist. Lisa uus kuupäevastatud raport või uuenda sama päeva olemasolevat, säilitades kõik teised päevad. Kuupäev kasuta vormingus `YYYY-MM-DD` Eesti aja järgi.

Iga loo andmeväljad:
- `category`: Eesti, Maailm, Majandus või Muu.
- `title`: selge ja informatiivne pealkiri.
- `summary`: lühike sissejuhatus, tavaliselt 2–3 lauset. Ära venita seda kunstlikult.
- `why`: „Miks see oluline on?“ selgitus, tavaliselt 2–3 sisulist lauset. Selgita tegelikke mõjusid, põhjuslikke seoseid, osapooli või seda, mida edaspidi jälgida; ära korda pealkirja.
- `detail`: pikem sisuline ülevaade, mis avaneb uudise juurest. Lisa vajalik taust, olulised faktid ja analüüs. See peab andma lugejale lühikokkuvõttest märgatavalt rohkem väärtust.
- `sources`: kontrollitud allikate nimed ja URL-id.

Portaalis on eraldi „Mis see leht on?“ vaade. Selle sisu on staatiline ning Dot ei muuda seda.

Kasuta ainult kontrollitud fakte ja asjakohaseid allikaviiteid. Erista fakte prognoosidest. Ära avalda tasuliste artiklite täistekste, privaatset teavet, paroole ega ligipääsuvõtmeid. Valideeri JSON enne commit'i.

Enne iga avaldamist kontrolli, et varasem arhiiv säilib. Tee commit ja push ainult harusse `website-v1` ning muuda ainult `news/reports.json`. Ära muuda kujundusfaile, avalehe teksti ega teisi harusid ilma omaniku selgesõnalise loata.

## Nädalakokkuvõte

Alates 7. detsembrist 2026 lisa lõppenud nädala kokkuvõte samas harus
`website-v1` faili `news/reports.json` põhitasandi loendisse `weeks`.
Esimene sobiv nädal on 30. november – 6. detsember. Koosta kokkuvõte alles
siis, kui Eesti aja järgi on alanud uus nädal ja kõigi seitsme kuupäeva kohta
on vähemalt ühe uudisega raport. Puuduva päeva korral kontrolli järgmisel
käivitusel uuesti. Säilita nii päevad kui teised nädalakirjed.
Nädalakirjel on esmaspäeva `date`, sisuline `title` ja samas vormingus
`stories` nagu päevauudistel. Lisa sama nädal ühe korra.
GitHub koostab ja avaldab lehe kuvamiseks vajalikud failid automaatselt.
