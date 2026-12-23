import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
m=open('main.html').read(); a=open('app.js').read()
glove=open('glove.svg').read(); fist=open('fist.svg').read()
sh=open('splash.html').read().replace('STEP IN','ENTER ARENA')
sj=open('splash.js').read().replace('setTimeout(() => sp.remove(), 560);','setTimeout(() => sp.remove(), 560); if (!replay) afterSplash();')
out=(m.replace('{{SPLASH_CSS}}',open('splash.css').read()).replace('{{POSTER_CSS}}',open('poster.css').read())
 .replace('{{SVG}}',open('svg.html').read()).replace('{{SPLASH_HTML}}',sh).replace('{{FIST}}',glove).replace('{{FIST_NAV}}',fist)
 .replace('{{APP_JS}}',a+'\n'+sj))
assert '{{' not in out and out.count('class="phone"')==1
open('../index.html','w').write(out); print('built')
