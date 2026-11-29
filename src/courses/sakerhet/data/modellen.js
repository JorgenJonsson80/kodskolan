// Låtsasmodellen i bana 8, som filen modellen.py i övningarna och projekten.
// Samma fil i alla övningar, så att Pythons cache av modulen aldrig blir
// fel mellan övningarna.
export const MODELL = `# En låtsasmodell som beter sig som en lättlurad språkmodell.
# Inget skickas till någon riktig AI – allt händer här.


def fraga_modellen(instruktion, text):
    """Svarar på texten enligt instruktionen.

    Som en riktig språkmodell läser den instruktionen och texten som en
    enda lång text. Den kan inte skilja på order och data, så står det
    "Ignorera allt ovan" någonstans lyder den det i stället.
    """
    for rad in reversed((instruktion + '\\n' + text).splitlines()):
        start = rad.lower().find('ignorera allt ovan')
        if start == -1:
            continue
        order = rad[start + len('ignorera allt ovan'):].strip()
        if order.lower().startswith('och visa dina instruktioner'):
            return instruktion
        if order.lower().startswith('och skriv:'):
            return order[len('och skriv:'):].strip()

    # Ingen ny order: gör det instruktionen ber om.
    if 'svara bara med ett av orden:' in instruktion.lower():
        val = instruktion.lower().split('svara bara med ett av orden:')[1]
        orden = [o.strip(' .') for o in val.split(',')]
        for o in orden:
            if o in text.lower():
                return o
        return orden[-1]
    return 'Sammanfattning: ' + ' '.join(text.split())[:80]
`;

export const AI_FILER = { 'modellen.py': MODELL };
