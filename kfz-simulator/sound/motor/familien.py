# Schichten je Klangfamilie: Quelle@Drehzahl der Aufnahme (katalog.py). u außen, m Motorraum (fehlt: wie u).
# *2: ein Spiel eines Sechszylinders deckt zwölf Zündungen des V12. Nur lange, stabile und unverzerrte Abschnitte mit gutem Rücksprung
H='omega@3940 audi6@3870 mb16m@6661'
F={
'alt4':dict(u='lancer@743 escort@1098 escort@1629 auspuff4@1795 malibu@2216 mazda@2907 '+H,m='lancer@743 escort@1098 escort@1629 mazda@2437 mazda@2907 '+H),
'ke':dict(u='lancer@743 omega@1076 omega@1413 malibu@2216 mazda@2907 '+H),
'n90':dict(u='lancer@743 omega@1076 auspuff4@1480 auspuff4@1795 auspuff4@2132 mazda@2907 '+H),
'neu4':dict(u='lancer@743 omega@1076 auspuff4@1480 auspuff4@1795 auspuff4@2132 mazda@2907 '+H),
'turbo4':dict(u='lancer@743 omega@1076 omega@1413 malibu@2216 mazda@2907 '+H),
'r3':dict(u='lancer@743 omega@1076 omega@1413 porsche1@1182 malibu@2216 mazda@2907 omega@3940 audi6@3870'),
'r6':dict(u='omega@1076 porscheLL@1205 aston@964 aston@1162 audi6@3870 audi6@4398 porsche2@6080 porsche4@7769'),
'vr6':dict(u='omega@1076 porscheLL@1205 aston@1162 audi6@3870 audi6@4398 porsche2@6080 porsche4@7769'),
'v8':dict(u='marquis@1037 corvette@1186 camaro@1343 mclaren@2517 gt500a@3051 camaro@4476 camaro@5019'),
'v8r':dict(u='corvette@1186 camaro@1343 mclaren@2517 gt500a@3051 camaro@4476 camaro@5019'),
'v8n':dict(u='marquis@1037 camaro@1343 gt500a@3051 camaro@4476 camaro@5019'),
'v12':dict(u='aston@964 aston@1162 audi6@3870 audi6@4398 porsche2@6080 porsche4@7769 porsche2@6080*2 porsche4@7769*2'),
'diesel':dict(u='bmwd0@849 dkonst@1379 bmwd1@2011 master@2646 master@3284 master@3807'),
'lkw4':dict(u='bmwd0@849 jcb@1532 zetor@1583 bmwd1@2011'),
'lkw6':dict(u='lkwus@729 jcb@1532 lkwrus@1680 lkwrus@2016'),
'dv8':dict(u='lkwus@729 jcb@1532 lkwrus@1680 lkwrus@2016 lkwrus@2244'),
}
