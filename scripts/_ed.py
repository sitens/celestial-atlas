def edit(p, a, b, cnt=1):
    s = open(p, encoding='utf-8', newline='').read()
    crlf = '\r\n' in s
    if crlf: a = a.replace('\r\n', '\n').replace('\n', '\r\n'); b = b.replace('\r\n', '\n').replace('\n', '\r\n')
    assert a in s, (p, a[:70])
    open(p, 'w', encoding='utf-8', newline='').write(s.replace(a, b, cnt))
