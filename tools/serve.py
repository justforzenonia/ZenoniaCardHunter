"""Local dev server for the game: like `python -m http.server`, but tells the browser never to cache, so a fresh
reload always runs the newest code. Usage: python tools/serve.py [port]   (serves the zenonia_rpg folder on 127.0.0.1)

THE PUBLIC GAME SERVER (2026-11-19, the user's website): python tools/serve.py 8766 --public
  serves ROOT/www (the website: www/index.html, the game in www/play/, see tools/build_site.py) to Caddy on this machine, which
  adds https. Co-op rooms, the market board and hero codes answer any site and the phone app. Anything that belongs to one PC
  only is switched off: the disk copy of saves (/save, /save/list, /save/archive), photos and folder listings. Requests are
  size-capped, and rooms and hero codes are limited in number, so strangers can't fill the server's memory."""
import functools, http.server, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = '--public' in sys.argv
BODY_MAX = 512 << 10   # (public: the largest co-op message or hero a request may carry)


class NoCache(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'   # keep-alive: online co-op's many small messages reuse one connection instead of opening a new one each time

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')   # the browser keeps files but asks every time; unchanged ones come back as a tiny 304 (the 9.5 MB pack isn't sent again on each reload or co-op join)
        if self._shared(): self.send_header('Access-Control-Allow-Origin', '*')
        super().end_headers()

    # THE PHONE APP AND FRIENDS (2026-11-19, the user chose "Phone app + friends"): the app's pages come from inside the app, so its
    # calls to this server are from another origin. Only the MARKET board and the hero codes (save/share) answer such calls; the
    # game's files, the save slots and the photos stay for pages served from here.
    def _shared(self):
        p = (getattr(self, 'path', '') or '').split('?')[0]
        # (/health too, 2026-11-20: the website's "Server online" light on GitHub Pages asks it from another site, and without this
        # header the browser hid the answer, so the light said "Server down" while the server was up)
        # (/crowd/ too, 2026-12-30: TOGETHER and World Damage. Without it the server counted a call but the browser hid the answer, so the
        # game took it for lost and sent the same damage again)
        return p.startswith('/market/') or p.startswith('/visit/') or p.startswith('/net/') or p.startswith('/rank/') or p.startswith('/invboard/') or p.startswith('/crowd/') or p in ('/save/share', '/health', '/cloud/save', '/stats/hello', '/stats/click', '/stats/clicks', '/stats/beat', '/stats/step', '/lag/report', '/lag/get')   # (co-op too: the app and the website's game meet in the same rooms)

    def _private(self):   # (public server: what belongs to one PC only)
        p = (getattr(self, 'path', '') or '').split('?')[0]
        return PUBLIC and (p in ('/save', '/save/list', '/save/archive', '/photo', '/photo/list') or p.startswith('/photos/') or p.startswith('/saves/'))

    def _too_big(self):
        if PUBLIC and int(self.headers.get('Content-Length') or 0) > BODY_MAX:
            self.close_connection = True; self.send_error(413); return True
        return False

    def list_directory(self, path):   # (public: no folder listings)
        if PUBLIC: self.send_error(404); return None
        return super().list_directory(path)

    def do_OPTIONS(self):   # the browser's question before a POST from another origin
        if not self._shared(): return self.send_error(405)
        self.send_response(204)
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.send_header('Access-Control-Allow-Private-Network', 'true'); self.send_header('Access-Control-Max-Age', '600'); self.send_header('Content-Length', '0')
        self.end_headers()

    def log_message(self, *a):
        pass

    def copyfile(self, src, dst):   # Python 3.15's own copy cut the last 2 KB off the 9.5 MB pack.bin, so the game never finished loading
        while True:
            b = src.read(1 << 16)
            if not b: break
            dst.write(b)
        dst.flush()


    # ---- ONLINE CO-OP RELAY (js/net.js): rooms held in memory, a few small JSON messages, nothing written to disk. A room has one
    # host and up to NET_GUESTS guests, each with an id (gid) the relay gives them when they join.
    #   POST /net/host  {seed, profile}          -> {room}           the host opens a room
    #   GET  /net/info?room=R                    -> host info        a guest checks the room and gets the world seed ("full" when it is)
    #   POST /net/join?room=R  {profile}         -> {ok, gid}        a guest joins (409 when the room is full)
    #   POST /net/leave?room=R[&who=guest&gid=G] -> {ok}             the host closes the room, or a guest steps out of it
    #   GET  /net/hello?room=R                   -> [{gid, hello}]   the host learns who is in (guests heard from in the last 5 s)
    #   POST /net/in?room=R&gid=G {input} · GET /net/in?room=R -> {gid: [inputs]}   guests' keys to the host (queued, read once;
    #                                                               a guest missing from the answer has left)
    #   POST /net/snap?room=R  {snapshot} · GET /net/snap?room=R -> latest   the host's world to the guests
    def _net(self, method):
        import json, random, string, threading, time, urllib.parse
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query); room = (q.get('room') or [''])[0].upper(); gid = (q.get('gid') or [''])[0]
        n = int(self.headers.get('Content-Length') or 0); body = self.rfile.read(n) if n else b''
        R = ROOMS.get(room)
        def out(obj, raw=None, code=200):
            b = raw if raw is not None else json.dumps(obj).encode()
            self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        if u.path == '/net/ping': return out({ 'ok': True })
        # (2026-12-13: which start of this server this is; a game that finds its room gone asks, and a new one means the server
        # restarted, so it reopens the room or rejoins it instead of giving up, js/netlink.js)
        if u.path == '/net/boot': return out({ 'boot': NET_BOOT, 'shared': 1 })   # (shared: SHARED STORES, asked by tools/move_server.py)   # a no-op the test harness (tools/test/coop_harness.js __wait) polls to pass time
        if u.path == '/net/addr':   # this computer's addresses on the home network, for the Log's HOST CODE tab
            global NET_IPS
            if NET_IPS is None:   # (looked up once: the lookup is slow on Windows)
                import socket
                try: NET_IPS = [ip for ip in socket.gethostbyname_ex(socket.gethostname())[2] if not ip.startswith('127.')]
                except OSError: NET_IPS = []
            ips = NET_IPS
            return out({ 'ips': ips if self.server.server_address[0] == '0.0.0.0' and not PUBLIC else [], 'port': self.server.server_address[1] })
        if u.path == '/net/raidrec': r = raid_records(body if method == 'POST' else None, self.server.server_address[1]); return out(r, code=400 if 'error' in r else 200)
        # (2026-12-23, online stability item 108) POST /net/raidstat {numbers}: how one game's connection was in a raid; GET: the last ones
        if u.path == '/net/raidstat': r = raid_stats(body if method == 'POST' else None, self.server.server_address[1], market_ip(self)); return out(r, code=400 if 'error' in r else 200)
        # (2026-12-23, online stability item 5, two hosts at once) hk: the host's key, given when a room is opened or taken over and
        # sent with every call only its host may make. A host who was away while a friend took the room over has the old key: told so
        # (409), instead of both games running the fight. A game from before keys sends none: to it the room is gone (404).
        hk = (q.get('hk') or [''])[0]
        def not_host(R): return None if host_key_ok(R, hk) else out({ 'error': 'not the host' }, code=409 if hk else 404)
        with NET_LOCK:
            for k in [k for k, v in ROOMS.items() if time.time() - v['seen'] > 600]: ws_close_room(ROOMS.pop(k))   # (rooms nobody has touched for 10 minutes close)
            if u.path == '/net/host' and method == 'POST':
                if len(ROOMS) >= ROOMS_MAX: return out({ 'error': 'the server is full, try again soon' }, code=503)
                # (2026-12-13, online stability: want=CODE asks for that code back, the host's game reopening its room after this
                # server restarted, so the friends' and invader's games find it again; given when it is free)
                want = (q.get('want') or [''])[0].upper()
                code = want if len(want) == 4 and want.isalpha() and want not in ROOMS else ''.join(random.choice('ABCDEFGHJKLMNPQRSTUVWXYZ') for _ in range(4))
                while code in ROOMS: code = ''.join(random.choice('ABCDEFGHJKLMNPQRSTUVWXYZ') for _ in range(4))
                # (a room opened again: its newcomers' numbers start higher, so none gets the number of a friend still finding their way back)
                ROOMS[code] = { 'info': body, 'guests': {}, 'next': 20 if want else 0, 'snap': b'null', 'seen': time.time(), 'proto': net_proto(body), 'hk': host_key(body), 'gen': gen_id() }
                return out({ 'room': code, 'boot': NET_BOOT, 'hk': ROOMS[code]['hk'] })
            # INVASIONS (js/invasion.js, 2026-12-01): a host who signed the Pact of the Gods marks their room open to invaders
            #   GET /net/invfind?lv=L[&not=ROOM][&claim=1] -> {room, seed, name, lv} the open world waiting longest, for an invader of level L
            #   (404: none). claim=1 (2026-12-04, the background search): the world is held for that invader for 20 s, so two
            #   searching at once never cross into the same world.
            #   POST /net/invopen?room=R {lv, name, seed, busy} -> {ok}   ·   POST /net/invclose?room=R -> {ok}
            # Level range: an invader of level L reaches hosts from L x 0.9 to L x 1.1 + 20 (never much weaker players); with nobody
            # in range, the open world nearest their level.
            # THE LINE (2026-12-07, the user picked "first come, first served both ways"): each searching hunter sends a seeker id
            # (sid); they wait in INV_SEEKERS, oldest first, and the open worlds go out oldest first: the hunter who has waited
            # longest gets the world that has waited longest (in their level range, else the nearest level). A hunter who stops
            # asking for 8 s leaves the line. want=CID (CROSS BACK): that hunter's own world, if it is open, past the line.
            if u.path == '/net/invfind':
                try: lv = int((q.get('lv') or ['1'])[0])
                except ValueError: lv = 1
                skip = (q.get('not') or [''])[0].upper(); now = time.time()
                sid = (q.get('sid') or [''])[0][:24] or ('anon%d' % random.randrange(1 << 30))
                want = (q.get('want') or [''])[0][:24]
                claim = (q.get('claim') or [''])[0] == '1'
                me = (q.get('me') or [''])[0][:24]
                for k in [k for k, v in INV_PAIRS.items() if now > v['until']]: del INV_PAIRS[k]
                for k in [k for k, v in INV_SEEKERS.items() if now - v['seen'] > 8]: del INV_SEEKERS[k]
                # (2026-12-13: pv/pmin, the hunter's game version: only worlds whose game can play with theirs, net_fits)
                mine_p = net_proto_q(q)
                pact = [(k, v['inv']) for k, v in ROOMS.items() if v.get('inv') and k != skip and now - v.get('hseen', v['seen']) < 8 and net_fits(v.get('proto', (1, 1)), mine_p)
                        and sum(1 for g in v['guests'].values() if now - g['seen'] < 5) < NET_GUESTS]
                ready = [(k, I) for k, I in pact if not I.get('busy') and now - I.get('claimed', 0) >= 20
                         and not any(now - g['seen'] < 5 and g.get('inv') for g in ROOMS[k]['guests'].values())]
                def give(k, I):
                    if claim: I['claimed'] = now; INV_SEEKERS.pop(sid, None)
                    return out({ 'room': k, 'seed': I.get('seed'), 'name': I.get('name'), 'lv': I.get('lv') })
                if want:
                    B = me and INV_PAIRS.get(tuple(sorted((me, want))))
                    if B and B.get('done'): return out({ 'error': 'just met', 'wait': int(B['until'] - now) + 1 }, code=404)
                    hit = [(k, I) for k, I in ready if I.get('cid') == want]
                    if hit:
                        # (a cross back taken: this pair is kept apart for 2 minutes once that hunt ends, /net/invpair; if the end
                        # is never reported, 8 minutes from now)
                        if claim and me: INV_PAIRS[tuple(sorted((me, want)))] = { 'until': now + 480, 'done': False }
                        return give(*hit[0])
                    return out({ 'error': 'that world is not open', 'gone': not any(I.get('cid') == want for k, I in pact) }, code=404)
                S = INV_SEEKERS.get(sid) or { 'since': now }
                S.update({ 'lv': lv, 'seen': now, 'not': skip, 'me': me }); INV_SEEKERS[sid] = S
                line = sorted(INV_SEEKERS.items(), key=lambda e: e[1]['since'])
                avail = sorted(ready, key=lambda e: e[1].get('since') or now)
                for n, (s_id, s_) in enumerate(line):
                    m_ = s_.get('me'); kept = { (a if b == m_ else b) for (a, b) in INV_PAIRS if m_ and m_ in (a, b) }
                    mine = [e for e in avail if e[0] != s_.get('not') and e[1].get('cid') not in kept]
                    if not mine: continue   # (nothing here for them, a world they just met included: the next in line may still fit)
                    L = s_['lv']; fit = [e for e in mine if L * 0.9 <= e[1].get('lv', 1) <= L * 1.1 + 20]
                    got = fit[0] if fit else min(mine, key=lambda e: abs(e[1].get('lv', 1) - L))
                    if s_id == sid: return give(*got)
                    avail.remove(got)
                place = [e[0] for e in line].index(sid) + 1
                return out({ 'error': 'no open world', 'pact': len(pact), 'ready': len(ready), 'place': place, 'line': len(line) }, code=404)
            # AFTER A CROSS BACK (2026-12-07, the user: "after 1 cross back same players dont macth for another 2min"): the host
            # reports each living hunt's end, GET /net/invpair?a=HOSTCID&b=INVADERCID; a pair that met through CROSS BACK is then
            # kept apart for 2 minutes: neither is matched with the other, and CROSS BACK between them waits (404 'just met', wait s).
            if u.path == '/net/invpair':
                a = (q.get('a') or [''])[0][:24]; b = (q.get('b') or [''])[0][:24]; now = time.time()
                k = tuple(sorted((a, b))); B = INV_PAIRS.get(k)
                if a and b and B and not B.get('done'): B.update({ 'until': now + 120, 'done': True })
                return out({ 'ok': True })
            # THE LIVE COUNT (2026-12-07, the user picked "live count"): GET /net/invcount -> { open, crossing }: worlds open to
            # invaders right now and hunters searching (asked in the last 8 s). Echoes and champions are never counted.
            if u.path == '/net/invcount':
                now = time.time()
                for k in [k for k, v in INV_SEEKERS.items() if now - v['seen'] > 8]: del INV_SEEKERS[k]
                opn = sum(1 for k, v in ROOMS.items() if v.get('inv') and now - v.get('hseen', v['seen']) < 8 and not v['inv'].get('busy')
                          and not any(now - g['seen'] < 5 and g.get('inv') for g in v['guests'].values()))
                return out({ 'open': opn, 'crossing': len(INV_SEEKERS) })
            # ONLINE RAID (js/onlineraid.js, 2026-12-22, the user: "Replace coop with online raid play up to 4 people to defeat a boss
            # as fast as possible"; strangers only, no room codes). A host waiting in a raid room marks it open (raidopen); a hunter
            # who chooses ONLINE RAID asks raidfind for one and joins it, or opens their own when there is none.
            #   GET  /net/raidfind[?want=ROOM][&not=ROOM]  -> {room, seed, n}   the open room with the most hunters (then the oldest);
            #        want=ROOM: that room, open or mid-fight, for a hunter coming back after a lost connection. 404: none.
            #        A room handed out is held for that hunter 10 s, so two searching at once never both take its last place.
            #   POST /net/raidopen?room=R {open, n, since}  ·  GET /net/raidcount -> {rooms, hunters}
            #   GET  /net/raidrec -> {week, wbest, best, x}  ·  POST /net/raidrec {ms, names, x}   the fastest clears (this week, ever)
            #        (2026-12-23: the boss got four times the health, RAID_X. Its clears are kept on their own; one from an older game,
            #        with the small boss, isn't taken. The old records stay under the old key, zch_raidrec)
            # (2026-12-22, online raid) POST /net/raidtake?room=R {seed, profile} -> {room, boot}: the host of raid room R left or went
            # silent (6 s), so the next hunter in line takes the room over under the same code and the rest of the party rejoin it.
            # 409 while R's host is still there. Raid rooms only (a gone room is taken as new).
            # (2026-12-23, online stability item 9) the hunter taking over reloads their game, which takes a phone 10-20 s: they have
            # RAID_LOAD to be heard from, and if that fails, the next in line may take it. It used to be refused for 10 minutes, as a
            # room just taken over had no 'raid' mark yet.
            if u.path == '/net/raidtake' and method == 'POST':
                now = time.time(); old = ROOMS.get(room)
                if len(room) != 4 or not room.isalpha(): return out({ 'error': 'bad room' }, code=400)
                # (tk: the same hunter asking again, as the answer never reached them)
                tk = (q.get('tk') or [''])[0][:12]
                if old is not None and tk and old.get('tk') == tk and old.get('loading'): return out({ 'room': room, 'boot': NET_BOOT, 'hk': old['hk'] })
                if old is not None:
                    if not old.get('raid') or (host_quiet(old, now) < 6 and not given(old, now)): return out({ 'error': 'the host is still there', 'loading': bool(old.get('loading')) }, code=409)
                    ws_close_room(ROOMS.pop(room))
                if len(ROOMS) >= ROOMS_MAX: return out({ 'error': 'the server is full, try again soon' }, code=503)
                try: seed = json.loads(body or b'{}').get('seed')
                except (ValueError, AttributeError): seed = None
                ROOMS[room] = { 'info': body, 'guests': {}, 'next': old['next'] if old else 20, 'snap': b'null', 'seen': now, 'hseen': now, 'proto': net_proto(body), 'hk': host_key(body), 'gen': gen_id(), 'loading': True, 'tk': tk,
                                'raid': { 'open': False, 'n': 1, 'seed': seed, 'since': now, 'held': [] } }
                return out({ 'room': room, 'boot': NET_BOOT, 'hk': ROOMS[room]['hk'] })
            if u.path == '/net/raidfind':
                now = time.time(); mine_p = net_proto_q(q); want = (q.get('want') or [''])[0].upper(); skip = set((q.get('not') or [''])[0].upper().split(','))
                def spare(k, v):
                    live = sum(1 for g in v['guests'].values() if now - g['seen'] < 20)
                    held = len([t for t in v['raid'].get('held', []) if now - t < 10])
                    return NET_GUESTS - live - held
                if want and want in ROOMS and ROOMS[want].get('raid') and host_quiet(ROOMS[want], now) < (6 if q.get('q') else 8) and not given(ROOMS[want], now):   # (q=1: a friend in that room, asking whether its host is gone)
                    # (gen: which host's room this is, so a friend knows a new one took over; loading: their game is still starting)
                    v = ROOMS[want]; return out({ 'room': want, 'seed': v['raid'].get('seed'), 'n': v['raid'].get('n', 1), 'back': True, 'gen': v.get('gen'), 'loading': bool(v.get('loading')) })
                # (2026-12-23: asked only about their own room, a friend is never told of another one: they waited for good, and nobody took over)
                if want and q.get('q'): return out({ 'error': 'that room has no host' }, code=404)
                open_ = [(k, v) for k, v in ROOMS.items() if v.get('raid') and v['raid'].get('open') and k not in skip and now - v.get('hseen', v['seen']) < 8
                         and net_fits(v.get('proto', (1, 1)), mine_p) and spare(k, v) > 0]
                if not open_: return out({ 'error': 'no open raid room' }, code=404)
                k, v = sorted(open_, key=lambda e: (-e[1]['raid'].get('n', 1), e[1]['raid'].get('since') or now))[0]
                v['raid'].setdefault('held', []).append(now); v['raid']['held'] = [t for t in v['raid']['held'] if now - t < 10]
                return out({ 'room': k, 'seed': v['raid'].get('seed'), 'n': v['raid'].get('n', 1) })
            if u.path == '/net/raidcount':
                now = time.time(); rooms = hunters = 0
                for k, v in ROOMS.items():
                    if not v.get('raid') or now - v.get('hseen', v['seen']) >= 8: continue
                    if v['raid'].get('open'): rooms += 1
                    hunters += 1 + sum(1 for g in v['guests'].values() if now - g['seen'] < 5)
                return out({ 'rooms': rooms, 'hunters': hunters })
            # VISITING WORLDS (2026-12-26, js/visit.js, the user: "i joined the raid room and sent me into a randoms person world, i want to
            # turn that into a feature"). A hunter whose OPEN MY WORLD is on marks their room (visopen); another asks for one at random.
            #   POST /net/visfind {k, lv, blk: [ids], not: [ids]} -> {room, seed, id, name, lv} · 404 none
            #   POST /net/visopen?room=R {open, only, lv, name, seed, k, blk: [ids]} · POST /net/visclose?room=R
            #   GET  /net/viscount -> {open}
            # k is the caller's own secret; everyone else only ever sees its id (vis_id). A world takes one visitor at a time, never one its
            # hunter blocked, and one handed out is held 12 s for whoever got it.
            if u.path == '/net/viscount': return out({ 'open': len(vis_open(time.time())) })
            if u.path == '/net/visfind' and method == 'POST':
                try: I = json.loads(body or b'{}')
                except ValueError: I = {}
                me = vis_id(I.get('k')) if isinstance(I, dict) else None
                if not me: return out({ 'error': 'bad request' }, code=400)
                now = time.time(); mine_p = net_proto_q(q); skip = set(vis_ids(I.get('blk')))
                L = [(k, v) for k, v in vis_open(now) if v['vis']['id'] != me and v['vis']['id'] not in skip and me not in v['vis']['blk'] and net_fits(v.get('proto', (1, 1)), mine_p)]
                far = [e for e in L if e[1]['vis']['id'] not in set(vis_ids(I.get('not')))]   # (worlds just visited only when there is no other)
                L = far or L
                if not L: return out({ 'error': 'no open world' }, code=404)
                try: lv = int(I.get('lv') or 1)
                except (TypeError, ValueError): lv = 1
                L.sort(key=lambda e: abs(e[1]['vis']['lv'] - lv)); k, v = random.choice(L[:4])
                v['vis']['held'] = (now, me); V = v['vis']
                return out({ 'room': k, 'seed': V['seed'], 'id': V['id'], 'name': V['name'], 'lv': V['lv'] })
            if not R: return out({ 'error': 'no such room' }, code=404)
            # (only the host's own calls from here on, by their key)
            if u.path in ('/net/raidopen', '/net/raidgive', '/net/invopen', '/net/invclose', '/net/visopen', '/net/visclose', '/net/hello') or (u.path == '/net/in' and method != 'POST') or (u.path == '/net/snap' and method == 'POST') or (u.path == '/net/leave' and (q.get('who') or [''])[0] != 'guest'):
                if not host_key_ok(R, hk): return not_host(R)
            # (2026-12-23, online stability item 77) POST /net/raidgive?room=R&on=1: the host put the game away in the middle of a fight
            # and hands the room on: RAID_GIVE seconds later the next hunter may take it. on=0: they are back
            if u.path == '/net/raidgive' and method == 'POST':
                if (q.get('on') or [''])[0] == '1': R.setdefault('give', time.time())
                else: R.pop('give', None)
                return out({ 'ok': True })
            if u.path == '/net/raidopen' and method == 'POST':
                try: I = json.loads(body or b'{}')
                except ValueError: I = {}
                old = R.get('raid') or {}
                R['raid'] = { 'open': bool(I.get('open')), 'n': max(1, min(4, int(I.get('n') or 1))), 'seed': I.get('seed'), 'since': old.get('since') or time.time(), 'held': old.get('held', []) }
                R['seen'] = time.time(); return out({ 'ok': True })
            if u.path == '/net/invopen' and method == 'POST':
                try: I = json.loads(body or b'{}')
                except ValueError: I = {}
                old = R.get('inv') or {}; busy = bool(I.get('busy'))
                # (since: when this world last opened to invaders; it starts again each time it closes, indoors, mid-hunt or resting)
                since = None if busy else (old.get('since') if not old.get('busy') and old.get('since') else time.time())
                R['inv'] = { 'lv': int(I.get('lv') or 1), 'name': str(I.get('name') or '')[:24], 'seed': I.get('seed'), 'busy': busy, 'claimed': old.get('claimed', 0), 'since': since, 'cid': str(I.get('cid') or '')[:24] }   # (a world held for a searching invader stays held)
                R['seen'] = time.time(); return out({ 'ok': True })
            if u.path == '/net/visopen' and method == 'POST':
                try: I = json.loads(body or b'{}')
                except ValueError: I = {}
                me = vis_id(I.get('k')) if isinstance(I, dict) else None
                if not me: return out({ 'error': 'bad request' }, code=400)
                try: lv = max(1, min(999, int(I.get('lv') or 1)))
                except (TypeError, ValueError): lv = 1
                R['vis'] = { 'open': bool(I.get('open')), 'only': bool(I.get('only')), 'lv': lv, 'name': vis_name(I.get('name')), 'seed': I.get('seed'), 'id': me, 'blk': vis_ids(I.get('blk')), 'held': (R.get('vis') or {}).get('held') }
                R['seen'] = time.time(); return out({ 'ok': True, 'id': me })
            if u.path == '/net/visclose' and method == 'POST': R.pop('vis', None); R['seen'] = time.time(); return out({ 'ok': True })
            if u.path == '/net/invclose' and method == 'POST': R.pop('inv', None); R['seen'] = time.time(); return out({ 'ok': True })
            R['seen'] = time.time(); G = R['guests']
            # (2026-12-08: hseen is when the HOST last called (hello, its keys poll, a snapshot): an invader is only offered a world
            # whose host spoke in the last 8 s; a guest still polling a room whose host closed the game no longer keeps it 'open')
            if u.path == '/net/hello' or (u.path == '/net/in' and method != 'POST') or (u.path == '/net/snap' and method == 'POST'): R['hseen'] = time.time(); R.pop('loading', None)
            live = { k: g for k, g in G.items() if time.time() - g['seen'] < 5 }   # (a guest counts as there while their keys keep coming)
            # (2026-12-13: a friend whose phone lost its signal keeps their place 20 s, like an invader, so they can come back as the
            # same player; the host's game waits 15 s for them, js/net.js NET.drop)
            kept = { k: g for k, g in G.items() if time.time() - g['seen'] < 20 }
            full = len(kept) >= NET_GUESTS
            if u.path == '/net/info': return out(None, R['info'][:-1] + b', "full": true}' if full and R['info'].endswith(b'}') else R['info'])
            if u.path == '/net/join' and method == 'POST':
                # (2026-12-26, visits: who a visitor is comes from their secret, vk, which goes no further than here; without one nobody
                # is a visitor. A world open to visitors takes nobody else, but for the pact's invaders)
                try: J = json.loads(body or b'{}')
                except ValueError: J = None
                if isinstance(J, dict) and isinstance(J.get('profile'), dict) and ('vk' in J or 'visitor' in J['profile'] or R.get('vis')):
                    who = vis_id(J.pop('vk', None)); J['profile'].pop('visitor', None); V = R.get('vis'); again = (q.get('want') or [''])[0]
                    if who:
                        others = [g for k, g in G.items() if k != again and time.time() - g['seen'] < 20]
                        if not V or who in V['blk'] or who == V['id'] or others or not (V['open'] or again): return out({ 'error': 'that world is closed' }, code=410)
                        J['profile']['visitor'] = who
                    elif V and V.get('only') and not (J['profile'].get('invasion') and R.get('inv')): return out({ 'error': 'no such room' }, code=404)
                    body = json.dumps(J, separators=(',', ':')).encode()
                # (guests who vanished without a word make room; an invader keeps their place 20 s, the hunt's reconnect grace,
                # js/invasion.js INV.grace, 2026-12-03)
                for k in [k for k in G if k not in kept]:
                    g = G.pop(k)
                    if g.get('ws'): g['ws'].close()
                # (2026-12-13: want=GID, a friend coming back after a lost signal or a server restart, gets their own place back)
                want = (q.get('want') or [''])[0]
                back = want if want[:1] == 'g' and want[1:].isdigit() and len(want) < 8 else ''
                if back and back in G:
                    g = G.pop(back)
                    if g.get('ws'): g['ws'].close()
                if full and not back: return out({ 'error': 'room full' }, code=409)
                # (2026-12-13: games too far apart in version to play together, js/netlink.js NET_PROTO; 426 says update)
                if not net_fits(R.get('proto', (1, 1)), net_proto(body)): return out({ 'error': 'version', 'host': R.get('proto', (1, 1))[0] }, code=426)
                if back: new = back; R['next'] = max(R['next'], int(back[1:]))
                else: R['next'] += 1; new = 'g%d' % R['next']
                G[new] = { 'hello': body, 'inq': [], 'seen': time.time(), 'inv': b'"invasion":1' in body }   # (inv: an invader, js/invasion.js)
                return out({ 'ok': True, 'gid': new, 'boot': NET_BOOT, 'hp': list(R.get('proto', (1, 1))), 'gen': R.get('gen') })
            # (2026-12-12, invasion lag: friends the host already has, named in known=g1,g2, come without their whole profile;
            # ws:1 marks a friend on the open line, /net/ws)
            if u.path == '/net/hello':
                known = set(((q.get('known') or [''])[0]).split(','))
                return out(None, b'[' + b','.join(b'{"gid":"' + k.encode() + b'"' + (b',"ws":1' if g.get('ws') and g['ws'].open else b'') + (b'' if k in known else b',"hello":' + g['hello']) + b'}' for k, g in live.items()) + b']')
            if u.path == '/net/in' and method == 'POST':
                g = G.get(gid)
                if not g: return out({ 'error': 'not in this room' }, code=410)
                g['seen'] = time.time(); g['inq'].append(body); g['inq'] = g['inq'][-60:]; return out({ 'ok': True })
            if u.path == '/net/in':
                parts = []
                for k, g in G.items(): parts.append(b'"' + k.encode() + b'":[' + b','.join(g['inq']) + b']'); g['inq'] = []
                return out(None, b'{' + b','.join(parts) + b'}')
            if u.path == '/net/snap' and method == 'POST':
                R['snap'] = body
                for g in G.values():   # (friends on the open line get it pushed, from a host on an older game too)
                    if g.get('ws'): g['ws'].send(body, latest=True)
                return out({ 'ok': True })
            if u.path == '/net/snap': return out(None, R['snap'])
            if u.path == '/net/leave' and method == 'POST':
                if (q.get('who') or [''])[0] == 'guest':
                    g = G.pop(gid, None)
                    if g and g.get('ws'): g['ws'].close()
                else: ws_close_room(ROOMS.pop(room, None))
                return out({ 'ok': True })
        return out({ 'error': 'bad request' }, code=400)

    # THE OPEN LINE (2026-12-12, the user: invading "was so laggy it was unplayable"; js/netlink.js). One WebSocket per player
    # that stays open, so nothing waits to be asked for:
    #   GET /net/ws?room=R          the host's line: each message from it is a snapshot (kept as /net/snap's, and pushed to every
    #                               friend on a line); to it come the friends' keys as {"g": GID, "i": keys}
    #   GET /net/ws?room=R&gid=G    a friend's line: each message from it is their keys (pushed to the host's line, or queued for
    #                               /net/in when the host has none); to it come the host's snapshots
    # 'p' is a keep-alive and is dropped. A friend slow to read gets the newest snapshot, not a pile of old ones.
    # (2026-12-23, online stability items 2, 15 and 34) p=1, a game that asks "still there?": 'P12' is answered {"pong":12} at once, so
    # it knows its ping and notices a dead line in seconds. A friend's says how many snapshots they have ('P12:340'): no more than
    # WS_AHEAD are ever on their way to them, so a slow phone is never sent the past, only the newest once it has caught up.
    def _ws(self):
        import base64, hashlib, time, urllib.parse
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        room = (q.get('room') or [''])[0].upper(); gid = (q.get('gid') or [''])[0]
        # (2026-12-13: z=1, a game that squeezes and unsqueezes snapshots itself (binary messages, raw deflate): Render's proxy drops
        # the line's own squeezing (permessage-deflate), so the games do it. Told so by a first message {"z":1})
        gz = (q.get('z') or [''])[0] == '1'
        key = self.headers.get('Sec-WebSocket-Key', '')
        if 'websocket' not in (self.headers.get('Upgrade') or '').lower() or not key: return self.send_error(400)
        with NET_LOCK:
            R = ROOMS.get(room)
            if not R or (gid and gid not in R['guests']): return self.send_error(404)
            if not gid and not host_key_ok(R, (q.get('hk') or [''])[0]): return self.send_error(409)
        accept = base64.b64encode(hashlib.sha1((key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
        self.close_connection = True
        # (2026-12-13: messages squeezed when the browser offers it (permessage-deflate): a snapshot is ~75% smaller (5.8 KB to 1.5 KB measured). Each one on
        # its own (no_context_takeover), so a dropped or skipped snapshot never spoils the next)
        deflate = 'permessage-deflate' in (self.headers.get('Sec-WebSocket-Extensions') or '')
        self.send_response(101); self.send_header('Upgrade', 'websocket'); self.send_header('Connection', 'Upgrade'); self.send_header('Sec-WebSocket-Accept', accept)
        if deflate: self.send_header('Sec-WebSocket-Extensions', 'permessage-deflate; server_no_context_takeover; client_no_context_takeover')
        self.end_headers(); self.wfile.flush()
        self.connection.settimeout(WS_IDLE)
        # (small messages leave at once instead of being held back to be bundled with the next one: ~30 ms each otherwise)
        try: self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        except OSError: pass
        c = WsConn(self.connection, deflate); c.z = gz
        with NET_LOCK:
            R = ROOMS.get(room); g = (R['guests'].get(gid) if R else None) if gid else None
            if not R or (gid and not g): c.close(); return
            holder = g if gid else R
            old = holder.get('ws'); holder['ws'] = c
            if gid: g['seen'] = time.time()
        if old: old.close()
        if (q.get('p') or [''])[0] == '1': c.send(b'{"z":%d,"pp":1}' % (1 if gz else 0))
        elif gz: c.send(b'{"z":1}')
        try:
            while c.open:
                op, data = ws_read(self.rfile, BODY_MAX, c)
                if op is None: break
                if data == b'p': continue
                if op == 1 and data[:1] == b'P' and len(data) < 40:   # (no lock: a busy room never makes a ping look slow)
                    n, _, got = data[1:].partition(b':')
                    if got.isdigit(): c.ack(int(got))
                    if n.isdigit(): c.send(b'{"pong":' + n + b'}')
                    continue
                # (a squeezed snapshot from the host: unsqueezed once here, for games that can't and for the requests fallback)
                packed = None
                if op == 2:
                    if gid: continue
                    try:
                        dz = zlib.decompressobj(-15); plain = dz.decompress(data, BODY_MAX)
                        if dz.unconsumed_tail: continue
                    except zlib.error: continue
                    packed, data = data, plain
                now = time.time()
                with NET_LOCK:
                    R = ROOMS.get(room)
                    if not R: break
                    if not gid and R.get('ws') is not c: break
                    R['seen'] = now
                    if not gid:
                        R['hseen'] = now; R['snap'] = data; R.pop('loading', None)
                        keep = b'"host":{' in data
                        for g in R['guests'].values():
                            w_ = g.get('ws')
                            if not w_: continue
                            if packed is not None and w_.z: w_.send(packed, latest=True, op=2, keep=keep)
                            else: w_.send(data, latest=True, keep=keep)
                    else:
                        g = R['guests'].get(gid)
                        if not g or g.get('ws') is not c: break
                        g['seen'] = now
                        h = R.get('ws')
                        if h and h.open: h.send(b'{"g":"' + gid.encode() + b'","i":' + data + b'}')
                        else: g['inq'].append(data); g['inq'] = g['inq'][-60:]
        except (OSError, ValueError): pass
        finally:
            c.close()
            with NET_LOCK:
                R = ROOMS.get(room)
                holder = R and (R['guests'].get(gid) if gid else R)
                if holder and holder.get('ws') is c: holder.pop('ws', None)

    # A COPY OF THE SAVE ON DISK: the game keeps its save in the browser's storage, which has come back empty after app restarts.
    # Each save is also posted here and written to saves/slot_<port>.json (the previous one kept as .bak), and the game reads it
    # back when its own storage has no save. Keyed by port, so a test server (8767) never touches the real game's copy (8766).
    #   GET /save -> the last copy (404 when there is none) · POST /save {profile json} -> {ok}
    #   GET /save/list -> [{f, name, lv, gold, at}] this device's archived heroes, newest first · GET /save/archive?f=FILE -> one
    #   POST /save?keep=1 -> as POST /save, but the copy it replaces is always archived first (restoring an archived hero)
    #   POST /save/share {profile} -> {code} · GET /save/share?c=CODE -> that profile, once (&peek=1 only looks): MOVING A HERO
    #   (settings.js SEND HERO / GET HERO). Codes are 5 letters, last 30 minutes and are kept only in memory.
    def _save(self, method):
        import json, re, urllib.parse
        # one copy per device: this computer keeps slot_<port>.json; a phone or tablet playing over the home network gets its own
        # file, named for its address, so it can never overwrite the copy of the hero on this computer
        ip = self.client_address[0]; who = '' if ip in ('127.0.0.1', '::1', '::ffff:127.0.0.1') else '_' + ''.join(c if c.isalnum() else '_' for c in ip)
        port = self.server.server_address[1]; d = os.path.join(ROOT, 'saves'); f = os.path.join(d, 'slot_%d%s.json' % (port, who))
        a = os.path.join(d, 'archive', '%d%s' % (port, who))   # (each device's archived heroes in a folder of their own)
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        def out(b):
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        if u.path == '/save/list':
            rows = []
            for x in (os.listdir(a) if os.path.isdir(a) else []):
                try: p = json.loads(open(os.path.join(a, x), 'rb').read()); rows.append({ 'f': x, 'name': (p.get('look') or {}).get('name') or 'hero', 'lv': p.get('lv') or 1, 'gold': p.get('gold') or 0, 'at': int(os.path.getmtime(os.path.join(a, x))) })
                except Exception: pass
            return out(json.dumps(sorted(rows, key=lambda r: -r['at'])).encode())
        if u.path == '/save/archive':
            x = (q.get('f') or [''])[0]
            if not re.fullmatch(r'[A-Za-z0-9_-]+_Lv\d+_\d{8}-\d{6}\.json', x) or not os.path.exists(os.path.join(a, x)): return self.send_error(404)
            return out(open(os.path.join(a, x), 'rb').read())
        if u.path == '/save/share':
            now = time.time()
            with SAVE_LOCK:
                for k in [k for k, v in SHARES.items() if v[1] < now]: SHARES.pop(k, None)
                if method == 'GET':
                    c = ((q.get('c') or [''])[0]).strip().upper(); v = SHARES.get(c) if (q.get('peek') or [''])[0] == '1' else SHARES.pop(c, None)   # (peek=1: look without using it up)
                    return out(v[0]) if v else self.send_error(404)
                n = int(self.headers.get('Content-Length') or 0); body = self.rfile.read(n) if n else b''
                if len(body) < 50 or not body.startswith(b'{'): return self.send_error(400)
                import random
                if len(SHARES) >= SHARES_MAX: return self.send_error(503)
                code = ''.join(random.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(5))
                SHARES[code] = (body, now + 1800)
            return out(json.dumps({ 'code': code }).encode())
        if method == 'GET':
            if not os.path.exists(f): return self.send_error(404)
            return out(open(f, 'rb').read())
        n = int(self.headers.get('Content-Length') or 0); body = self.rfile.read(n) if n else b''
        if len(body) < 50 or not body.startswith(b'{'): return self.send_error(400)
        os.makedirs(d, exist_ok=True)
        with SAVE_LOCK:
            save_archive(f, a, body, force=(q.get('keep') or [''])[0] == '1')
            tmp = f + '.tmp'; open(tmp, 'wb').write(body)
            if os.path.exists(f): os.replace(f, f + '.bak')
            os.replace(tmp, f)
        b = b'{"ok": true}'; self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

    # THE MARKET BOARD (js/market.js, 2026-11-19): players on this server list cards and gear for gold; anyone else here can buy them,
    # even while the seller is away. Kept in saves/market_<port>.json (a test server on another port has its own board).
    #   GET  /market/list                      -> { listings: [...], now }
    #   GET  /market/mine?mid=                 -> { earned, sold: [...], back: [...] }   (gold and returned items waiting)
    #   POST /market/post    { mid, sname, kind, item, price }  -> { ok, id }
    #   POST /market/buy     { mid, bname, id }                 -> { ok, item, kind, price }  |  { err }
    #   POST /market/cancel  { mid, id }                        -> { ok, item, kind }
    #   POST /market/collect { mid }                            -> { gold, sold: [...], back: [...] }  (then cleared)
    # Listings older than MARKET_DAYS go back to their seller (collected with the gold).
    def _market(self, method):
        import json, time, random, string, urllib.parse, re
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        n = int(self.headers.get('Content-Length') or 0)
        if n > 64 << 10: self.close_connection = True; return self.send_error(413)
        body = self.rfile.read(n) if n else b''
        def out(obj, code=200):
            b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        port = self.server.server_address[1]; f = os.path.join(ROOT, 'saves', 'market_%d.json' % port)
        try: req = json.loads(body, parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c))) if body else {}   # (no NaN / Infinity)
        except Exception: return out({ 'err': 'bad request' }, 400)
        mid = str(req.get('mid') or (q.get('mid') or [''])[0])[:40]
        # A7 (2026-11-27): a market id is the game's own kind (letters and digits); anything else is not a player
        if mid and not re.fullmatch(r'[A-Za-z0-9_-]{4,40}', mid): return out({ 'err': 'bad request' }, 400)
        ip = market_ip(self)
        with MARKET_LOCK, Shared() as db:
            if KV_URL:   # (the hosted server: the board lives in the Upstash database, SHARED STORES below)
                try: M = db.load('zch_market', method == 'POST') or { 'listings': [], 'earned': {}, 'sold': {}, 'back': {} }
                except Exception: return out({ 'err': 'The market is waking up: try again in a moment' }, 503)
            else:
                try: M = json.loads(open(f, 'rb').read())
                except Exception: M = { 'listings': [], 'earned': {}, 'sold': {}, 'back': {} }
            now = int(time.time()); changed = False
            # A7: any market call, at most MARKET_CALLS a minute from one address (the board is read on opening and on R)
            if not market_rate('call', ip, now, 60, MARKET_CALLS): return out({ 'err': 'Slow down a little: try again in a minute' }, 429)
            for L in [L for L in M['listings'] if now - L['at'] > MARKET_DAYS * 86400]:   # too old: back to its seller
                M['listings'].remove(L); M['back'].setdefault(L['seller'], []).append({ 'kind': L['kind'], 'item': L['item'] }); changed = True
            def save():   # False: not saved, so nothing happened and the player is told to try again
                if KV_URL: return db.save(M)
                os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
                with open(tmp, 'w', encoding='utf-8') as o: json.dump(M, o)
                os.replace(tmp, f); return True
            res = None
            # (each seller's id stays on the server: anyone holding it could collect their gold. The list says which are yours.)
            if u.path == '/market/list': res = { 'listings': [dict({ k: v for k, v in L.items() if k != 'seller' }, mine=bool(mid) and L['seller'] == mid) for L in M['listings']], 'now': now }
            elif u.path == '/market/mine': res = { 'earned': M['earned'].get(mid, 0), 'sold': M['sold'].get(mid, []), 'back': M['back'].get(mid, []) }
            elif method != 'POST' or not mid: res = ({ 'err': 'bad request' }, 400)
            elif u.path == '/market/post':
                kind, item, price = req.get('kind'), req.get('item'), req.get('price')
                if kind not in ('card', 'gear') or not isinstance(item, dict) or not isinstance(price, int) or not (1 <= price <= 10000000): res = ({ 'err': 'bad listing' }, 400)
                elif not market_item_ok(kind, item): res = ({ 'err': 'That is not a real item' }, 400)
                # A7: a price the item could sensibly fetch (MARKET_PRICE_K times what a shop asks for one like it)
                elif price > market_price_cap(kind, item): res = { 'err': 'That price is too high for this item: at most %s G' % format(market_price_cap(kind, item), ',') }
                elif len(M['listings']) >= MARKET_ALL: res = { 'err': 'The market is full right now: try again later' }
                elif not market_post_ok(ip, now) or not market_rate('post', mid, now, 60, 6): res = { 'err': 'Slow down a little: a few listings a minute' }
                elif not market_rate('postday', mid, now, 86400, MARKET_POSTS_DAY): res = { 'err': 'That is a lot of listings for one day: try again tomorrow' }
                elif sum(1 for L in M['listings'] if L['seller'] == mid) >= MARKET_MAX: res = { 'err': 'You can have %d listings at once' % MARKET_MAX }
                # A7: the very same item (its id and contents) can't be listed twice: a copied save's item, or one already up
                elif market_seen(M, mid, item, now): res = { 'err': 'That item is already on the market' }
                else:
                    lid = ''.join(random.choice(string.ascii_lowercase + string.digits) for _ in range(10))
                    M['listings'].append({ 'id': lid, 'seller': mid, 'sname': market_name(req.get('sname')), 'kind': kind, 'item': item, 'price': price, 'at': now })
                    market_seen(M, mid, item, now, add=True)
                    changed = True; res = { 'ok': True, 'id': lid }
            elif u.path in ('/market/buy', '/market/cancel'):
                L = next((L for L in M['listings'] if isinstance(req.get('id'), str) and L['id'] == req.get('id')), None)
                buy = u.path == '/market/buy'
                g = req.get('gold')
                if not L: res = { 'err': 'gone' }
                elif buy and L['seller'] == mid: res = { 'err': 'That one is yours' }
                elif not buy and L['seller'] != mid: res = { 'err': 'Not yours' }
                # A7: buying, a few a minute; a game that says how much gold it has (optional, js/market.js doesn't yet) must have enough
                elif buy and (not market_rate('buy', mid, now, 60, 10) or not market_rate('buyip', ip, now, 60, 20)): res = { 'err': 'Slow down a little: a few buys a minute' }
                elif not buy and not market_rate('cancel', mid, now, 60, 20): res = { 'err': 'Slow down a little: try again in a minute' }
                elif buy and isinstance(g, int) and not isinstance(g, bool) and g < L['price']: res = { 'err': 'Not enough gold' }
                # A7: gold through the market in a day, what one hero spends and one seller earns, so an edited game can't pour
                # made-up gold into a friend's save without limit
                elif buy and market_day_gold(M, 'spent', mid, now) + L['price'] > MARKET_DAY_GOLD: res = { 'err': 'That is all the buying one hero can do in a day: try again tomorrow' }
                elif buy and market_day_gold(M, 'gained', L['seller'], now) + L['price'] > MARKET_DAY_GOLD: res = { 'err': 'This seller has sold all they can today: try again tomorrow' }
                elif buy and market_ip_gold(ip, now) + L['price'] > MARKET_DAY_GOLD * 2: res = { 'err': 'That is all the buying from here for a day: try again tomorrow' }
                else:
                    M['listings'].remove(L); changed = True
                    if buy:
                        market_day_gold(M, 'spent', mid, now, L['price']); market_day_gold(M, 'gained', L['seller'], now, L['price']); market_ip_gold(ip, now, L['price'])
                        M['earned'][L['seller']] = M['earned'].get(L['seller'], 0) + L['price']
                        M['sold'].setdefault(L['seller'], []).append({ 'name': (L['item'].get('name') or L['item'].get('sp') or 'item'), 'kind': L['kind'], 'price': L['price'], 'buyer': market_name(req.get('bname'), 'someone'), 'at': now })
                    res = { 'ok': True, 'item': L['item'], 'kind': L['kind'], 'price': L['price'] }
            elif u.path == '/market/collect':
                if not market_rate('collect', mid, now, 60, 20): return out({ 'err': 'Slow down a little: try again in a minute' }, 429)
                res = { 'gold': M['earned'].pop(mid, 0), 'sold': M['sold'].pop(mid, []), 'back': M['back'].pop(mid, []) }; changed = True
            else: res = ({ 'err': 'unknown' }, 404)
            if changed and not save(): return out({ 'err': 'The market is busy: try again in a moment' }, 503)
        return out(*res) if isinstance(res, tuple) else out(res)

    # THE RANKING BOARD (js/rank.js, 2026-11-27): how many days a hero took to reach the end game, on three finish lines (story: the
    # Sun Sovereign; lv100: level 100; ch6: Chapter VI). A player chooses to share a result, with their hero's name. Kept in
    # saves/rank_<port>.json (the hosted server: the Upstash key zch_rank). One entry per device id (rid) per line, the best kept.
    #   GET  /rank/list?line=story            -> { line, top: [{ name, cls, days, playMs, at, est }], n }
    #   POST /rank/post { rid, name, cls, line, days, playMs, est } -> { ok, place }
    def _rank(self, method):
        import json, time, urllib.parse
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        if u.path in ('/rank/journey', '/rank/score'): return self._rank2(method, u, q)
        if u.path in ('/rank/move', '/rank/off'): return self._rank_move(method, u.path == '/rank/off')
        n = int(self.headers.get('Content-Length') or 0)
        if n > 8 << 10: self.close_connection = True; return self.send_error(413)
        body = self.rfile.read(n) if n else b''
        def out(obj, code=200):
            b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        try: req = json.loads(body, parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c))) if body else {}
        except Exception: return out({ 'err': 'bad request' }, 400)
        line = str(req.get('line') or (q.get('line') or ['story'])[0])
        if line not in ('story', 'lv100', 'ch6'): return out({ 'err': 'bad line' }, 400)
        # LIST2 item 19 (2026-11-28): a per-address limit (memory only, like the market's). The answer is a 400 with { err }, the
        # one failure js/rank.js shows the player in words (any other code reads as "could not reach the game server")
        ip, now = market_ip(self), time.time()
        if u.path == '/rank/list' and not market_rate('rank_list', ip, now, 60, RANK_LIST_MIN): return out({ 'err': 'Slow down a little: try again in a minute' }, 400)
        if u.path == '/rank/post' and (not market_rate('rank_post', ip, now, 60, RANK_POST_MIN) or not market_rate('rank_postday', ip, now, 86400, RANK_POST_DAY)):
            return out({ 'err': 'Slow down a little: try again later' }, 400)
        port = self.server.server_address[1]; f = os.path.join(ROOT, 'saves', 'rank_%d.json' % port)
        with MARKET_LOCK, Shared() as db:
            if KV_URL:
                try: R = db.load('zch_rank', method == 'POST' and u.path == '/rank/post') or {}
                except Exception: return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
            else:
                try: R = json.loads(open(f, 'rb').read())
                except Exception: R = {}
            L = R.setdefault(line, {})
            def top():
                rows = sorted(L.values(), key=lambda e: (e['days'], e.get('playMs') or 0))
                return [{ k: e.get(k) for k in ('name', 'cls', 'days', 'playMs', 'at', 'est') } for e in rows[:50]]
            if u.path == '/rank/list': return out({ 'line': line, 'top': top(), 'n': len(L) })
            if method != 'POST' or u.path != '/rank/post': return out({ 'err': 'bad request' }, 400)
            # LIST2 item 19: the entry is checked (rank_entry: a plain id, sane days and play time that fit in those days, a kind name)
            E = rank_entry(req)
            if isinstance(E, str): return out({ 'err': E }, 400)
            rid, days, pm = E['rid'], E['days'], E['playMs']
            old = L.get(rid)
            # (a new id from one address: a few a day at most, so one machine can't fill the board with made-up heroes)
            if not old and not market_rate('rank_new', ip, now, 86400, RANK_NEW_DAY): return out({ 'err': 'That is a lot of new heroes for one day: try again tomorrow' }, 400)
            if not old or (days, pm) < (old['days'], old.get('playMs') or 0):
                L[rid] = { 'name': E['name'], 'cls': E['cls'], 'days': days, 'playMs': pm, 'at': int(time.time()), 'est': E['est'] }
                rank_trim(R)
                if KV_URL:
                    if not db.save(R): return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
                else:
                    os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
                    with open(tmp, 'w', encoding='utf-8') as o: json.dump(R, o)
                    os.replace(tmp, f)
            # (an entry that didn't make the kept best is told its place just past the board)
            if rid not in L: return out({ 'ok': True, 'place': len(L) + 1 })
            mine = L[rid]; place = 1 + sum(1 for e in L.values() if (e['days'], e.get('playMs') or 0) < (mine['days'], mine.get('playMs') or 0))
            return out({ 'ok': True, 'place': place })

    # ONE ID FOR LIFE (2026-12-30, a player: "My account often disconnects it's record from the rankings"): a hero's id is now worked
    # out from their save (js/rank.js rankLifeRid). POST /rank/move { rid, was: [old ids] } -> { ok, moved } hands the rows of the old
    # ids to it on every board, the better row kept. An id is the owner's secret (no list ever shows one), so knowing it is the proof.
    # POST /rank/off { ids: [...] } -> { ok, gone } takes their rows off every board (2026-12-30, the switch ON RANKINGS: NO, js/rankjoin.js).
    def _rank_move(self, method, off=False):
        import json, time
        n = int(self.headers.get('Content-Length') or 0)
        if n > 2 << 10: self.close_connection = True; return self.send_error(413)
        body = self.rfile.read(n) if n else b''
        def out(obj, code=200):
            b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        try: req = json.loads(body) if body else {}
        except Exception: return out({ 'err': 'bad request' }, 400)
        ok = lambda r: isinstance(r, str) and 8 <= len(r) <= 40 and all(ch.isascii() and (ch.isalnum() or ch in '-_') for ch in r)
        rid, was = (req.get('rid'), req.get('was')) if isinstance(req, dict) else (None, None)
        if off: rid, was = 'off-off-', req.get('ids') if isinstance(req, dict) else None
        if method != 'POST' or not ok(rid) or not isinstance(was, list) or not (1 <= len(was) <= (8 if off else 6)) or not all(ok(w) and w != rid for w in was): return out({ 'err': 'bad entry' }, 400)
        ip, now = market_ip(self), time.time()
        if not market_rate('rank_move', ip, now, 60, 6) or not market_rate('rank_moveday', ip, now, 86400, 60): return out({ 'err': 'Slow down a little: try again later' }, 400)
        port, moved = self.server.server_address[1], 0
        for key, name, join in (('zch_rank', 'rank', rank_gone if off else rank_join), ('zch_score', 'score', rank_gone if off else score_join), ('zch_invboard', 'invboard', inv_gone if off else inv_join)):
            f = os.path.join(ROOT, 'saves', '%s_%d.json' % (name, port))
            with MARKET_LOCK, Shared() as db:
                if KV_URL:
                    # (looked at first: most heroes have no row on most boards, and then nothing is locked)
                    try:
                        if not join(db.load(key) or {}, rid, was): continue
                        X = db.load(key, True) or {}
                    except Exception: return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
                else:
                    try: X = json.loads(open(f, 'rb').read())
                    except Exception: X = {}
                k = join(X, rid, was)
                if not k: continue
                if KV_URL:
                    if not db.save(X): return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
                else:
                    tmp = f + '.tmp'
                    with open(tmp, 'w', encoding='utf-8') as o: json.dump(X, o)
                    os.replace(tmp, f)
                moved += k
        return out({ 'ok': True, 'gone' if off else 'moved': moved })

    # THE RANKING IN FOUR GROUPS (2026-12-12, a player: "the first 3 leaderboard categories have quite a bit of overlap", asking for
    # Ascension, card collection, Tower and PvP; the user picked four groups, BUILD IT). js/rank.js.
    #   JOURNEY  the three finish lines above as one board: a hero is ranked by how many of the three it has reached, then by the
    #            days to the last of them, then play time. It reads the same saved lines (zch_rank), so old results still count.
    #     GET  /rank/journey[?rid=R]  -> { top: [{ name, cls, playMs, story|lv100|ch6: { days, est } }], n, place }
    #     POST /rank/journey { rid, name, cls, lines: { story|lv100|ch6: { days, playMs, est } } } -> { ok, place }
    #   SCORES   one number each, higher is better, a tie goes to whoever reached it first (Upstash key zch_score):
    #            asc (Ascension level), tower (best Abyss Tower floor), arena (best Ranked Arena RP, against CPU rivals),
    #            book (Monster Book pages, out of tot).
    #     GET  /rank/score?board=B[&rid=R] -> { board, top: [{ name, cls, lv, n, tot }], n, place, mine }
    #     POST /rank/score { rid, board, name, cls, lv, n, tot, playMs } -> { ok, place }
    def _rank2(self, method, u, q):
        import json, time
        n = int(self.headers.get('Content-Length') or 0)
        if n > 8 << 10: self.close_connection = True; return self.send_error(413)
        body = self.rfile.read(n) if n else b''
        def out(obj, code=200):
            b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        try: req = json.loads(body, parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c))) if body else {}
        except Exception: return out({ 'err': 'bad request' }, 400)
        if not isinstance(req, dict): return out({ 'err': 'bad request' }, 400)
        ip, now = market_ip(self), time.time()
        if method == 'GET' and not market_rate('rank_list', ip, now, 60, RANK_LIST_MIN): return out({ 'err': 'Slow down a little: try again in a minute' }, 400)
        if method == 'POST' and (not market_rate('rank_post', ip, now, 60, RANK_POST_MIN) or not market_rate('rank_postday', ip, now, 86400, RANK_POST_DAY)):
            return out({ 'err': 'Slow down a little: try again later' }, 400)
        rid = req.get('rid') if method == 'POST' else (q.get('rid') or [''])[0]
        ok_rid = isinstance(rid, str) and 8 <= len(rid) <= 40 and all(ch.isascii() and (ch.isalnum() or ch in '-_') for ch in rid)
        port = self.server.server_address[1]
        with MARKET_LOCK, Shared() as db:
            if u.path == '/rank/journey':
                f = os.path.join(ROOT, 'saves', 'rank_%d.json' % port)
                if KV_URL:
                    try: R = db.load('zch_rank', method == 'POST') or {}
                    except Exception: return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
                else:
                    try: R = json.loads(open(f, 'rb').read())
                    except Exception: R = {}
                if method == 'POST':
                    if not ok_rid: return out({ 'err': 'bad entry' }, 400)
                    lines = req.get('lines')
                    if not isinstance(lines, dict) or not lines or any(k not in RANK_LINES for k in lines): return out({ 'err': 'bad entry' }, 400)
                    Es, skip, why = {}, [], ''   # (2026-12-25: a result that can't be taken is left out; the good ones still go up)
                    for line, v in lines.items():
                        if not isinstance(v, dict): skip.append(line); why = why or 'bad entry'; continue
                        E = rank_entry({ 'rid': rid, 'name': req.get('name'), 'cls': req.get('cls'), 'days': v.get('days'), 'playMs': v.get('playMs'), 'est': v.get('est'), 'rg': req.get('rg') })
                        if isinstance(E, str): skip.append(line); why = why or E; continue
                        Es[line] = E
                    if not Es: return out({ 'err': why or 'bad entry' }, 400)
                    known = any(rid in (R.get(line) or {}) for line in RANK_LINES)
                    if not known and not market_rate('rank_new', ip, now, 86400, RANK_NEW_DAY): return out({ 'err': 'That is a lot of new heroes for one day: try again tomorrow' }, 400)
                    changed = False
                    for line, E in Es.items():
                        L = R.setdefault(line, {}); old = L.get(rid)
                        if not old or (E['days'], E['playMs']) < (old['days'], old.get('playMs') or 0):
                            L[rid] = { 'name': E['name'], 'cls': E['cls'], 'days': E['days'], 'playMs': E['playMs'], 'at': int(now), 'est': E['est'] }; changed = True
                            if E['rg']: L[rid]['rg'] = E['rg']
                        elif old.get('name') != E['name'] or old.get('cls') != E['cls'] or (old.get('rg') or 0) != E['rg']:
                            old['name'], old['cls'] = E['name'], E['cls']; changed = True
                            if E['rg']: old['rg'] = E['rg']
                            else: old.pop('rg', None)
                    if rank_dedupe(R): changed = True
                    if changed:
                        rank_trim(R)
                        if KV_URL:
                            if not db.save(R): return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
                        else:
                            os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
                            with open(tmp, 'w', encoding='utf-8') as o: json.dump(R, o)
                            os.replace(tmp, f)
                # (a GET clears doubled rows from what it shows; they leave the stored board at the next share)
                if method != 'POST': R = json.loads(json.dumps(R)); rank_dedupe(R)
                rows = rank_journey(R)
                place = next((i + 1 for i, (k, _) in enumerate(rows) if k == rid), 0) if ok_rid else 0
                if method == 'POST': return out({ 'ok': True, 'place': place, **({ 'skipped': skip } if skip else {}) })
                return out({ 'top': [e for _, e in rows[:50]], 'n': len(rows), 'place': place })
            # the score boards
            board = str(req.get('board') if method == 'POST' else (q.get('board') or [''])[0])
            sn = season_board(board, now)
            if board not in SCORE_MAX and sn is None: return out({ 'err': 'bad board' }, 400)
            if method == 'POST' and sn is not None and not season_open(sn, now): return out({ 'err': 'That season is over' if sn < season_no(now) else 'That season has not begun' }, 400)
            f = os.path.join(ROOT, 'saves', 'score_%d.json' % port)
            if KV_URL:
                try: S = db.load('zch_score', method == 'POST') or {}
                except Exception: return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
            else:
                try: S = json.loads(open(f, 'rb').read())
                except Exception: S = {}
            L = S.setdefault(board, {})
            low = board in SCORE_LOW
            order = (lambda e: (e.get('n', 0), e.get('at') or 0)) if low else (lambda e: (-e.get('n', 0), e.get('at') or 0))
            def place():
                if not ok_rid or rid not in L: return 0
                me = order(L[rid]); return 1 + sum(1 for e in L.values() if order(e) < me)
            if method == 'GET':
                rows = sorted(L.values(), key=order)[:50]
                me = L.get(rid) if ok_rid else None
                return out({ 'board': board, 'top': [{ k: e.get(k) for k in ('name', 'cls', 'lv', 'n', 'tot', 'rg', 'cards', 'cn') if e.get(k) is not None } | ({ 'k': e['k'] } if i == 0 and e.get('k') else {}) for i, e in enumerate(rows)], 'n': len(L), 'place': place(), 'mine': me.get('n', 0) if me else 0 })
            E = score_entry(board, req)
            if isinstance(E, str): return out({ 'err': E }, 400)
            if not ok_rid: return out({ 'err': 'bad entry' }, 400)
            old = L.get(rid)
            if not old and not market_rate('score_new', ip, now, 86400, RANK_NEW_DAY * 15): return out({ 'err': 'That is a lot of new heroes for one day: try again tomorrow' }, 400)
            # (a score only goes up (a time only down); the time is when this number was first reached, for the tie)
            better = (lambda a, b: a < b) if low else (lambda a, b: a > b)
            at = int(now) if not old or better(E['n'], old.get('n', 0)) else old.get('at') or int(now)
            # (the cards belong to the number: an older, better score keeps its own; the same score shared again without any keeps them)
            if old and better(old.get('n', 0), E['n']):
                E['n'] = old['n']; E.pop('cards', None); E.pop('cn', None)
            # (cards held at sharing time, cn, never replace the ones the record was really made with)
            if old and E['n'] == old.get('n') and old.get('cards') and ('cards' not in E or (E.get('cn') and not old.get('cn'))):
                E['cards'] = old['cards']; E.pop('cn', None)
                if old.get('cn'): E['cn'] = 1
            E['at'] = at; L[rid] = E
            season_trim(S, now)
            if len(L) > SCORE_KEEP:
                for k, _ in sorted(L.items(), key=lambda kv2: order(kv2[1]))[SCORE_KEEP:]: L.pop(k, None)
            if KV_URL:
                if not db.save(S): return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
            else:
                os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
                with open(tmp, 'w', encoding='utf-8') as o: json.dump(S, o)
                os.replace(tmp, f)
            return out({ 'ok': True, 'place': place() })

    # THE HUNTERS BOARD (js/invasion.js RECORDS, 2026-12-02): invasion wins (survived + claimed), only for heroes whose player chose
    # to share. One entry per device id (rid). Kept in saves/invboard_<port>.json (the hosted server: the Upstash key zch_invboard).
    #   GET  /invboard/list[?rid=R]                    -> { top: [{ name, lv, wins }], n, place }  (place: that rid's, 0 if not on it)
    #   POST /invboard/post { rid, name, lv, wins }    -> { ok, place }  ·  POST /invboard/post { rid, off: true } -> { ok } (taken off)
    # TWO TOP 10s (2026-12-07, the user: "add ranking top 10 most defeated invaders and onther one for most succesful invades"):
    # a post also carries dl (living invaders defeated in your own world; no Fallen Champions, the user: "only live") and inv
    # (successful invasions), and (by=def reads dl; the first day's def, champions included, is no longer read)
    #   GET /invboard/list?by=def|inv[&rid=R] -> { top: [10 x { name, lv, n }], n, place, mine } ranked by that count.
    # (an entry from before keeps only its total; its two counts come with the hero's next post, never above that total)
    def _invboard(self, method):
        import json, random, time, urllib.parse
        u = urllib.parse.urlparse(self.path); q = urllib.parse.parse_qs(u.query)
        n = int(self.headers.get('Content-Length') or 0)
        if n > 4 << 10: self.close_connection = True; return self.send_error(413)
        body = self.rfile.read(n) if n else b''
        def out(obj, code=200):
            b = json.dumps(obj).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        try: req = json.loads(body, parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c))) if body else {}
        except Exception: return out({ 'err': 'bad request' }, 400)
        if not isinstance(req, dict): return out({ 'err': 'bad request' }, 400)
        ip, now = market_ip(self), time.time()
        if u.path in ('/invboard/list', '/invboard/echo') and not market_rate('inv_list', ip, now, 60, RANK_LIST_MIN): return out({ 'err': 'Slow down a little: try again in a minute' }, 400)
        if u.path == '/invboard/post' and (not market_rate('inv_post', ip, now, 60, INVB_POST_MIN) or not market_rate('inv_postday', ip, now, 86400, INVB_POST_DAY)):
            return out({ 'err': 'Slow down a little: try again later' }, 400)
        port = self.server.server_address[1]; f = os.path.join(ROOT, 'saves', 'invboard_%d.json' % port)
        def ok_rid(r): return isinstance(r, str) and 8 <= len(r) <= 40 and all(ch.isascii() and (ch.isalnum() or ch in '-_') for ch in r)
        def place(L, rid, key='wins'):
            if rid not in L: return 0
            w = L[rid].get(key, 0); return 1 + sum(1 for e in L.values() if e.get(key, 0) > w)
        with MARKET_LOCK, Shared() as db:
            if KV_URL:
                try: L = db.load('zch_invboard', method == 'POST' and u.path == '/invboard/post') or {}
                except Exception: return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
            else:
                try: L = json.loads(open(f, 'rb').read())
                except Exception: L = {}
            by = (q.get('by') or [''])[0]
            if u.path == '/invboard/list' and by in ('def', 'inv'):
                by = 'dl' if by == 'def' else by
                rows = sorted([e for e in L.values() if e.get(by, 0) > 0], key=lambda e: (-e.get(by, 0), e.get('at') or 0))[:10]
                rid = (q.get('rid') or [''])[0]; me = L.get(rid) if ok_rid(rid) else None
                return out({ 'top': [dict({ 'name': e.get('name'), 'lv': e.get('lv'), 'n': e.get(by, 0) }, **({ 'rg': e['rg'] } if e.get('rg') else {})) for e in rows], 'n': sum(1 for e in L.values() if e.get(by, 0) > 0),
                             'place': place(L, rid, by) if me and me.get(by, 0) > 0 else 0, 'mine': me.get(by, 0) if me else 0 })
            # OMINOUS ECHOES (2026-12-07): GET /invboard/echo?lv=L&rid=R -> { name, lv, cls, look } one shared hero (never your own)
            # whose class and look are known, nearest your level first (a few at random among the nearest), or 404
            if u.path == '/invboard/echo':
                try: lv = int((q.get('lv') or ['1'])[0])
                except ValueError: lv = 1
                rid = (q.get('rid') or [''])[0]
                pool = [e for k, e in L.items() if k != rid and e.get('cls') and isinstance(e.get('look'), dict)]
                if not pool: return out({ 'err': 'none' }, 404)
                pool.sort(key=lambda e: abs((e.get('lv') or 1) - lv))
                e = random.choice(pool[:5])
                return out({ 'name': e.get('name'), 'lv': e.get('lv'), 'cls': e.get('cls'), 'look': e.get('look') })
            if u.path == '/invboard/list':
                rows = sorted(L.values(), key=lambda e: (-e['wins'], e.get('at') or 0))[:50]
                rid = (q.get('rid') or [''])[0]
                return out({ 'top': [{ k: e.get(k) for k in ('name', 'lv', 'wins') } for e in rows], 'n': len(L), 'place': place(L, rid) if ok_rid(rid) else 0 })
            if method != 'POST' or u.path != '/invboard/post': return out({ 'err': 'bad request' }, 400)
            rid = req.get('rid')
            if not ok_rid(rid): return out({ 'err': 'bad entry' }, 400)
            if req.get('off'): L.pop(rid, None)
            else:
                wins, lv = req.get('wins'), req.get('lv')
                if not isinstance(wins, int) or isinstance(wins, bool) or not (0 <= wins <= INVB_WINS_MAX): return out({ 'err': 'bad entry' }, 400)
                if not isinstance(lv, int) or isinstance(lv, bool) or not (1 <= lv <= 999): return out({ 'err': 'bad entry' }, 400)
                name = rank_name(req.get('name'))
                if rank_rude(name): return out({ 'err': 'Please share with a kinder hero name' }, 400)
                old = L.get(rid)
                if not old and not market_rate('inv_new', ip, now, 86400, RANK_NEW_DAY): return out({ 'err': 'That is a lot of new heroes for one day: try again tomorrow' }, 400)
                # (wins only go up, a few at a time: one win is one invasion of at least a few minutes)
                if old and wins < old['wins']: wins = old['wins']
                if old and wins > old['wins'] + INVB_STEP: wins = old['wins'] + INVB_STEP   # (catches up over later posts)
                E = { 'name': name, 'lv': lv, 'wins': wins, 'at': int(now) }
                if rank_rg(req): E['rg'] = rank_rg(req)
                # (the echo's look: a class id and a small flat look, short plain values only; else the old ones stay)
                cls, look = req.get('cls'), req.get('look')
                if isinstance(cls, str) and 0 < len(cls) <= 24 and cls.replace('_', '').isalnum(): E['cls'] = cls
                elif old and old.get('cls'): E['cls'] = old['cls']
                def plain(v): return (isinstance(v, str) and len(v) <= 32) or (isinstance(v, (int, float)) and not isinstance(v, bool) and abs(v) < 1e9) or isinstance(v, bool)
                if isinstance(look, dict) and len(look) <= 24 and all(isinstance(k, str) and len(k) <= 24 and plain(v) for k, v in look.items()) and len(json.dumps(look)) <= 900:
                    E['look'] = { k: v for k, v in look.items() if k != 'name' }
                elif old and isinstance(old.get('look'), dict): E['look'] = old['look']
                for key in ('dl', 'inv'):
                    v = req.get(key)
                    if not isinstance(v, int) or isinstance(v, bool) or not (0 <= v <= INVB_WINS_MAX): v = old.get(key, 0) if old else 0
                    if old and key in old:
                        v = max(v, old[key]); v = min(v, old[key] + INVB_STEP)
                    elif old: v = min(v, old['wins'])
                    E[key] = min(v, wins)
                L[rid] = E
                if len(L) > INVB_KEEP:
                    for k, _ in sorted(L.items(), key=lambda kv2: (-kv2[1]['wins'], kv2[1].get('at') or 0))[INVB_KEEP:]: L.pop(k, None)
            if KV_URL:
                if not db.save(L): return out({ 'err': 'The board is waking up: try again in a moment' }, 503)
            else:
                os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
                with open(tmp, 'w', encoding='utf-8') as o: json.dump(L, o)
                os.replace(tmp, f)
            return out({ 'ok': True, 'place': place(L, rid) })

    # LAG REPORTS (2026-11-28, js/lagreport.js): a player who turned on SETTINGS > DISPLAY > LAG REPORT sends what it recorded
    # (frame times and what the game was doing, no names: the hero is only its level, class and zone) and gets a short code back.
    #   POST /lag/report {report, 200 KB at most} -> { ok, code } · GET /lag/get?code=CODE -> that report (404 when there is none)
    # Kept 14 days in Upstash on the hosted server (zch_lag:<code>), else as saves/lagreports/<time>_<code>.json on this PC.
    # Nothing lists them: only someone given a code can read that one report (tools/lag_fetch.py CODE).
    def _lag(self, method):
        import json, re, secrets, urllib.parse
        def out(obj, code=200, raw=None):
            b = raw if raw is not None else json.dumps(obj).encode()
            self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        ip, now = market_ip(self), time.time()
        if method == 'GET':
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            code = re.sub(r'[^A-Z0-9]', '', ((q.get('code') or [''])[0]).upper())
            if not re.fullmatch('[%s]{%d}' % (LAG_ABC, LAG_CODE_LEN), code): return out({ 'err': 'bad code' }, 400)
            if not lag_ok('get', ip, now): return out({ 'err': 'Slow down a little: try again in a few minutes' }, 429)
            try:
                if KV_URL: body = (kv(['GET', 'zch_lag:' + code]) or '').encode('utf-8')
                else:
                    f = lag_file(code)
                    body = open(f, 'rb').read() if f else b''
            except Exception: return out({ 'err': 'storage' }, 503)
            return out(None, raw=body) if body else out({ 'err': 'not found' }, 404)
        n = int(self.headers.get('Content-Length') or 0)
        if n < 20 or n > LAG_MAX: self.close_connection = True; return out({ 'err': 'too big' if n else 'empty' }, 413 if n else 400)
        body = self.rfile.read(n)
        if not lag_ok('post', ip, now): return out({ 'err': 'Slow down a little: try again later' }, 429)
        try: rep = lag_clean(json.loads(body))
        except Exception: rep = None
        if not rep: return out({ 'err': 'bad report' }, 400)
        code = ''.join(secrets.choice(LAG_ABC) for _ in range(LAG_CODE_LEN))
        rep['code'], rep['got'] = code, int(now * 1000)
        s = json.dumps(rep, ensure_ascii=False, separators=(',', ':'))
        try:
            if KV_URL: kv(['SET', 'zch_lag:' + code, s, 'EX', str(LAG_DAYS * 86400)])
            else:
                os.makedirs(LAG_DIR, exist_ok=True)
                with open(os.path.join(LAG_DIR, '%s_%s.json' % (time.strftime('%Y%m%d-%H%M%S', time.localtime(now)), code)), 'w', encoding='utf-8', newline='') as o: o.write(s)
        except Exception: return out({ 'err': 'storage' }, 503)
        return out({ 'ok': 1, 'code': code })

    # VISITS WHEN NOBODY IS ON (2026-12-26, js/visit.js). A hunter with OPEN MY WORLD on leaves an ECHO: a trimmed copy of their hero
    # and home others can visit. Whoever visits may leave one gift; it waits here until its hunter plays again. All POST, JSON; k is the
    # hunter's own secret (20-40 letters), known to nobody else: they are only ever named by its hash, id.
    #   /visit/echo {k, p: {hero}, blk: [ids]} | {k, off: 1}   leave or take down your echo   -> {ok, id}
    #   /visit/meet {k, lv, not: [ids]}                        one echo at random             -> {id, p} · 404 none
    #   /visit/gift {k, to: id, name, lv, cls, i, n}           i: flower, meal or note; n: which note   -> {ok}
    #   /visit/mail {k}                                        what was left for you          -> {id, list: [{u, by, name, lv, cls, i, n, at}]}
    #   /visit/ack  {k, n}                                     the first n have been taken    -> {ok}
    # Upstash: zch_vecho (a hash, id -> echo) and zch_vmail:ID (a list, 30 days). On a PC: saves/visit_<port>.json.
    def _visit(self):
        import json, random, time
        n = int(self.headers.get('Content-Length') or 0)
        def out(obj, code=200):
            b = json.dumps(obj, ensure_ascii=False).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        if n < 2 or n > VIS_BODY: self.close_connection = True; return self.send_error(413 if n > 2 else 400)
        try: q = json.loads(self.rfile.read(n), parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c)))
        except (ValueError, RecursionError): return out({ 'err': 'bad request' }, 400)
        me = vis_id(q.get('k')) if isinstance(q, dict) else None
        if not me: return out({ 'err': 'bad request' }, 400)
        ip, now, what = market_ip(self), time.time(), self.path.split('?')[0]
        most = { '/visit/echo': 20, '/visit/meet': 60, '/visit/gift': 20, '/visit/mail': 60, '/visit/ack': 60 }.get(what)
        if not most: return out({ 'err': 'bad request' }, 400)
        with MARKET_LOCK:
            if not market_rate(what, ip, now, 3600, most): return out({ 'err': 'Slow down a little: try again later' }, 429)
        S = VisStore(self.server.server_address[1])
        try:
            if what == '/visit/echo':
                if q.get('off'): S.echo_del(me); return out({ 'ok': 1, 'id': me })
                p = vis_hero(q.get('p'))
                if not p: return out({ 'err': 'bad hero' }, 400)
                S.echo_put(me, { 'at': int(now), 'blk': vis_ids(q.get('blk')), 'p': p }); return out({ 'ok': 1, 'id': me })
            if what == '/visit/meet':
                skip = set(vis_ids(q.get('not'))); L = []
                for i, e in S.echo_some(12):
                    if now - (e.get('at') or 0) > VIS_KEEP: S.echo_del(i); continue
                    if i != me and me not in (e.get('blk') or []): L.append((i, e))
                L = [e for e in L if e[0] not in skip] or L
                if not L: return out({ 'err': 'none' }, 404)
                i, e = random.choice(L); return out({ 'id': i, 'p': e['p'] })
            if what == '/visit/gift':
                to, i, k = q.get('to'), q.get('i'), q.get('n')
                if vis_ids([to]) != [to] or to == me or i not in ('flower', 'meal', 'note') or not isinstance(k, int) or isinstance(k, bool) or not 0 <= k < 64: return out({ 'err': 'bad gift' }, 400)
                e = S.echo_get(to)
                if not e or me in (e.get('blk') or []): return out({ 'err': 'none' }, 404)
                with MARKET_LOCK:
                    if not market_rate('vis_gift', me + to, now, 72000, 1): return out({ 'err': 'You left them something today already' }, 429)
                try: lv = max(1, min(999, int(q.get('lv') or 1)))
                except (TypeError, ValueError): lv = 1
                cls = q.get('cls') if isinstance(q.get('cls'), int) and not isinstance(q.get('cls'), bool) and 0 <= q.get('cls') < 64 else 0
                S.mail_put(to, { 'u': gen_id(), 'by': me, 'name': vis_name(q.get('name')), 'lv': lv, 'cls': cls, 'i': i, 'n': k, 'at': int(now * 1000) }); return out({ 'ok': 1 })
            if what == '/visit/mail': return out({ 'id': me, 'list': S.mail_get(me) })
            k = q.get('n')
            if isinstance(k, int) and not isinstance(k, bool) and 0 < k <= VIS_MAIL: S.mail_drop(me, k)
            return out({ 'ok': 1 })
        except Exception: return out({ 'err': 'storage' }, 503)

    # OTHER HUNTERS (2026-12-26, the 30 minute list R61-R68, js/crowd.js). All POST, with the visit secret k; others only see its id.
    #   /crowd/sync   {k, pv, on, name, cls, lv, look, area, do, kills, pts, tier, blk}  one call a minute while playing
    #                 -> {id, wk, goal, target, ghosts, open, league, love}      (on: they share their hero; off: nothing of theirs is kept)
    #   /crowd/boss   {k, on, name, cls, look, f}  the hour's boss: f, how much of one boss they have beaten so far (0-1) -> {h, sum, n, who}
    #   /crowd/note   {k, area, fx, fy, t, name}   a ready-made note on the ground (t: which one)      /crowd/notes {k, area} -> {list}
    #   /crowd/thank  {k, kind: note | ghost, id}  a thank-you to a note, or a wave to a ghost
    #   /crowd/gift   {k, to, name, lv, cls}       one summon coin a day to a hunter you have met (it waits in their mail)
    #   /crowd/guide  {k, p | off}  be a guide · {k, find: 1} -> a guide's hero · {k, done: id, name, lv}  their pupil has grown up
    #   /crowd/last   {k, wk}       how last week's league ended
    #   /crowd/dmg    {k, kills, dmg}  WORLD DAMAGE, live: the same counts as sync's, sent every few seconds in a fight, or empty to read the number
    def _crowd(self):
        import json
        n = int(self.headers.get('Content-Length') or 0)
        def out(obj, code=200):
            b = json.dumps(obj, ensure_ascii=False).encode(); self.send_response(code); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        if n < 2 or n > VIS_BODY: self.close_connection = True; return self.send_error(413 if n > 2 else 400)
        try: q = json.loads(self.rfile.read(n), parse_constant=lambda c: (_ for _ in ()).throw(ValueError(c)))
        except (ValueError, RecursionError): return out({ 'err': 'bad request' }, 400)
        me = vis_id(q.get('k')) if isinstance(q, dict) else None; what = self.path.split('?')[0][7:]
        if not me or what not in CROWD_RATE: return out({ 'err': 'bad request' }, 400)
        now = time.time()
        with MARKET_LOCK:
            span = 60 if what == 'dmg' else 3600
            if not market_rate('crowd_' + what, me, now, span, CROWD_RATE[what]) or not market_rate('crowdip_' + what, market_ip(self), now, span, CROWD_RATE[what] * 6): return out({ 'err': 'Slow down a little: try again later' }, 429)
        try: r = crowd_call(self.server.server_address[1], what, me, q, now)
        except Exception as e: print('crowd', what, repr(e), flush=True); return out({ 'err': 'storage' }, 503)
        return out(r[0], r[1]) if isinstance(r, tuple) else out(r)

    def do_GET(self):
        if self._private(): return self.send_error(404)
        if self.path == '/health': b = b'ok'; self.send_response(200); self.send_header('Content-Length', '2'); self.end_headers(); self.wfile.write(b); return
        if self.path.startswith('/market/'): return self._market('GET')
        if self.path.startswith('/rank/'): return self._rank('GET')
        if self.path.startswith('/invboard/'): return self._invboard('GET')
        if self.path.split('?')[0] == '/net/ws': return self._ws()
        if self.path.startswith('/net/'): return self._net('GET')
        if self.path.split('?')[0] == '/lag/get': return self._lag('GET')
        if self.path.split('?')[0] in ('/save', '/save/list', '/save/archive', '/save/share'): return self._save('GET')
        if self.path.split('?')[0] == '/cloud/save': return self._cloud('GET')
        if self.path.split('?')[0] == '/stats': return self._stats('GET')
        if self.path.split('?')[0] == '/stats/clicks': return self._clicks('GET')
        if self.path.split('?')[0] == '/stats/funnel': return self._funnel_page()
        if self.path.split('?')[0] == '/photo/list': return self._photo_list()
        return super().do_GET()

    def _photo_list(self):
        # the ALBUM (js/photo.js): the newest photos first, by name (the pictures themselves are served as plain files from photos/)
        import json, re
        d = os.path.join(ROOT, 'photos')
        names = sorted((n for n in (os.listdir(d) if os.path.isdir(d) else []) if re.fullmatch(r'zenonia_\d{8}-\d{6}(_\d+)?\.jpg', n)), reverse=True)[:120]
        out = json.dumps(names).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(out))); self.end_headers(); self.wfile.write(out)

    def do_POST(self):
        if self._private(): return self.send_error(404)
        if self._too_big(): return
        if self.path.startswith('/market/'): return self._market('POST')
        if self.path.startswith('/rank/'): return self._rank('POST')
        if self.path.startswith('/invboard/'): return self._invboard('POST')
        if self.path.startswith('/visit/'): return self._visit()
        if self.path.startswith('/crowd/'): return self._crowd()
        if self.path.startswith('/net/'): return self._net('POST')
        if self.path.split('?')[0] == '/lag/report': return self._lag('POST')
        if self.path.split('?')[0] in ('/save', '/save/share'): return self._save('POST')
        if self.path.split('?')[0] == '/cloud/save': return self._cloud('POST')
        if self.path.split('?')[0] == '/stats/hello': return self._stats('POST')
        if self.path.split('?')[0] == '/stats/click': return self._clicks('POST')
        if self.path.split('?')[0] == '/stats/beat': return self._beat()
        if self.path.split('?')[0] == '/stats/step': return self._step()
        if self.path.split('?')[0] == '/photo': return self._photo()
        self.send_error(405)

    # ONLINE BACKUP (2026-11-20, js/cloudsave.js): the website's game and the phone app keep the hero only on that one device, so a
    # cleared browser or a lost phone lost it. Each device makes a private backup code (16 letters, never sent anywhere but here);
    # the hero is stored under a hash of it, so the database never holds the code itself, and kept 180 days after the last backup.
    #   POST /cloud/save?k=CODE {profile} -> {ok, at} · GET /cloud/save?k=CODE -> that hero (404 when there is none)
    # In Upstash on the hosted server (KV_URL), else in saves/cloud/ on this PC. One backup per code every 20 s at most.
    def _cloud(self, method):
        import json, re, hashlib, urllib.parse
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        code = re.sub(r'[^A-Z0-9]', '', ((q.get('k') or [''])[0]).upper())
        if not re.fullmatch(r'[A-Z2-9]{16}', code): return self.send_error(400)
        h = hashlib.sha256(('zenonia-cloud:' + code).encode()).hexdigest(); key = 'cloud:' + h
        f = os.path.join(ROOT, 'saves', 'cloud', h + '.json')
        def out(b):
            self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)
        if method == 'GET':
            try: body = (kv(['GET', key]) or '').encode() if KV_URL else (open(f, 'rb').read() if os.path.exists(f) else b'')
            except Exception: return self.send_error(503)
            return out(body) if body else self.send_error(404)
        n = int(self.headers.get('Content-Length') or 0)
        if n < 50 or n > CLOUD_MAX: self.close_connection = True; return self.send_error(413 if n else 400)
        body = self.rfile.read(n)
        try: p = json.loads(body)
        except Exception: return self.send_error(400)
        if not isinstance(p, dict) or not p.get('lv') or not isinstance(p.get('gear'), list): return self.send_error(400)
        now = time.time()
        with SAVE_LOCK:
            if now - CLOUD_LAST.get(h, 0) < 20: return self.send_error(429)
            CLOUD_LAST[h] = now
            if len(CLOUD_LAST) > 20000: CLOUD_LAST.clear()
        try:
            if KV_URL: kv(['SET', key, body.decode('utf-8'), 'EX', str(180 * 86400)])
            else:
                os.makedirs(os.path.dirname(f), exist_ok=True)
                with open(f, 'wb') as o: o.write(body)
        except Exception: return self.send_error(503)
        return out(json.dumps({ 'ok': 1, 'at': int(now * 1000) }).encode())

    # PLAYER COUNT (2026-11-20; the user: "next", the last idea on the list). The website's game and the phone app say hello once
    # each time they start (js/playcount.js) with a random id made on that device (not tied to a name, a save or anything else).
    # The server only adds a hash of it to a HyperLogLog per day and per platform, a counter that tells how many different ids
    # it has seen but cannot list them, and keeps those 35 days. /stats shows the numbers: today, the last 7 and 30 days, app or
    # website. In Upstash on the hosted server, in memory on a PC.
    def _stats(self, method):
        import json, re, hashlib, urllib.parse
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        day = lambda back=0: time.strftime('%Y%m%d', time.gmtime(time.time() - back * 86400))
        if method == 'POST':
            dev = (q.get('d') or [''])[0]; plat = (q.get('p') or [''])[0]
            if not re.fullmatch(r'[A-Za-z0-9]{12,40}', dev) or plat not in ('web', 'app'): return self.send_error(400)
            h = hashlib.sha256(('zenonia-count:' + dev).encode()).hexdigest()[:24]
            try:
                for key in ('stats:all:' + day(), 'stats:%s:%s' % (plat, day())):
                    if KV_URL: kv(['PFADD', key, h]); kv(['EXPIRE', key, str(35 * 86400)])
                    else: STATS_MEM.setdefault(key, set()).add(h)
                live_mark(h)   # (just opened: playing now, js/playcount.js keeps it fresh with /stats/beat)
                if plat == 'web': people_add('play', h)   # (opening the website's game counts as hitting Play: the same id as the landing page)
            except Exception: return self.send_error(503)
            self.send_response(204); self.end_headers(); return
        def count(keys):
            if KV_URL: return int(kv(['PFCOUNT', *keys]) or 0)
            u = set();
            for k in keys: u |= STATS_MEM.get(k, set())
            return len(u)
        try:
            res = { 'today': count(['stats:all:' + day()]), 'last_7_days': count(['stats:all:' + day(i) for i in range(7)]),
                    'last_30_days': count(['stats:all:' + day(i) for i in range(30)]),
                    'today_app': count(['stats:app:' + day()]), 'today_website': count(['stats:web:' + day()]),
                    'website_35_days': count(['stats:web:' + day(i) for i in range(35)]), 'app_35_days': count(['stats:app:' + day(i) for i in range(35)]),
                    'people_play': people_count('play'), 'people_download': people_count('download'),
                    'days': { day(i): count(['stats:all:' + day(i)]) for i in range(14) }, 'note': 'different devices that opened the game (UTC days)' }
        except Exception: return self.send_error(503)
        # FIRST STEPS (2026-11-28): the new heroes' funnel, as plain lines (the table with every build: /stats/funnel)
        try: res['funnel'] = { 'last_7_days': funnel_lines(7), 'last_30_days': funnel_lines(30), 'table': '/stats/funnel' }
        except Exception: res['funnel'] = 'unavailable'
        b = json.dumps(res, indent=1).encode()
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

    # PLAY AND DOWNLOAD COUNTS ON THE WEBSITE (2026-11-26; the user: "add how many people downloaded or hit play on the website and
    # include past play and download button"). The landing page shows how many different people hit Play and how many downloaded
    # the Android app, next to those buttons. A click sends POST /stats/click?d=<id>&k=play|download with the same random device id
    # the game's player count uses (localStorage zch_device, shared by the landing page and play/), and GET /stats/clicks gives
    # {play, download}. Each person counts once: their hashed id goes into a HyperLogLog that never expires (people:play,
    # people:download). The past is in them too: opening the website's game has said hello since 2026-11-21 (stats:web:<day>),
    # and those devices are merged into people:play (the same hashes, so nobody counts twice), and the phone apps that said hello
    # before this counter existed (stats:app:<day>) are merged once into people:download (people:merged marks it done).
    def _clicks(self, method):
        import json, re, hashlib, urllib.parse
        try: people_merge_past()
        except Exception: pass
        if method == 'POST':
            q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            dev = (q.get('d') or [''])[0]; kind = (q.get('k') or [''])[0]
            if not re.fullmatch(r'[A-Za-z0-9]{12,40}', dev) or kind not in ('play', 'download'): return self.send_error(400)
            ip = (self.headers.get('X-Forwarded-For') or self.client_address[0]).split(',')[0].strip()
            if not click_ok(ip, time.time()): return self.send_error(429)
            try: people_add(kind, hashlib.sha256(('zenonia-count:' + dev).encode()).hexdigest()[:24])
            except Exception: return self.send_error(503)
            self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers(); return
        # (2026-12-07: the two people counts are kept for CLICKS_CACHE s, so a page view answers at once instead of two Upstash
        # round trips; 'now' is in memory and always fresh)
        try:
            now_t = time.time()
            if not CLICKS_CACHE_V or now_t - CLICKS_CACHE_V[0] > CLICKS_CACHE:
                CLICKS_CACHE_V[:] = [now_t, people_count('play'), people_count('download')]
            b = json.dumps({ 'play': CLICKS_CACHE_V[1], 'download': CLICKS_CACHE_V[2], 'now': live_count() }).encode()
        except Exception: return self.send_error(503)
        self.send_response(200); self.send_header('Content-Type', 'application/json'); self.send_header('Content-Length', str(len(b))); self.end_headers(); self.wfile.write(b)

    # PLAYING NOW (2026-11-28, the user chose a real count over a made-up 1-11): the game says hello when it starts and then sends
    # POST /stats/beat?d=<id> every 4 minutes while its tab is in view (js/playcount.js). The server keeps, in memory only, the
    # hashed id and when it was last heard; GET /stats/clicks adds 'now', the ids heard in the last LIVE_WINDOW seconds.
    def _beat(self):
        import re, hashlib, urllib.parse
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        dev = (q.get('d') or [''])[0]
        if not re.fullmatch(r'[A-Za-z0-9]{12,40}', dev): return self.send_error(400)
        live_mark(hashlib.sha256(('zenonia-count:' + dev).encode()).hexdigest()[:24])
        self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers()

    # FIRST STEPS (2026-11-28; the user: "if 1000 people play i want atleast 20 to be players", BUILD IT). js/funnel.js sends
    #   POST /stats/step?s=<step>&b=<build>&h=<hero id>
    # once per hero for each first step it reaches (FUNNEL_STEPS). The hero id is random, made when the hero is created, and is
    # not the device id, a name or the save. The server keeps only a hash of it in one HyperLogLog per step and UTC day (and
    # per step and build), a counter that tells how many different heroes it has seen but cannot list them; they expire after
    # 30 days. On a PC without Upstash the same hashes sit in saves/funnel_stats.json, pruned to 30 days. Nothing else is kept
    # (no address: the per-address limit lives in memory). GET /stats/funnel shows the table; /stats has the same as lines.
    def _step(self):
        import re, urllib.parse
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        s = (q.get('s') or [''])[0]; h = (q.get('h') or [''])[0]; b = (q.get('b') or [''])[0] or 'dev'
        if s not in FUNNEL_KEYS or not re.fullmatch(r'[A-Za-z0-9]{16,40}', h) or not re.fullmatch(r'[A-Za-z0-9._-]{1,32}', b): return self.send_error(400)
        ip = (self.headers.get('X-Forwarded-For') or self.client_address[0]).split(',')[0].strip()
        if not funnel_ok(ip, time.time()): return self.send_error(429)
        try: funnel_add(s, h, b)
        except Exception: return self.send_error(503)
        self.send_response(204); self.send_header('Content-Length', '0'); self.end_headers()

    def _funnel_page(self):
        try: out = funnel_html().encode('utf-8')
        except Exception: return self.send_error(503)
        self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8'); self.send_header('Content-Length', str(len(out))); self.end_headers(); self.wfile.write(out)

    def _photo(self):
        # PHOTO (F2 in the game, js/photo.js): a JPEG of the world, saved into the game folder's photos/ (this computer only)
        import time
        n = int(self.headers.get('Content-Length') or 0)
        if n <= 0 or n > 8 << 20:   # (an empty or too-large body is not read: the connection is closed instead)
            self.close_connection = True; return self.send_error(413)
        body = self.rfile.read(n)
        if self.client_address[0] not in ('127.0.0.1', '::1', '::ffff:127.0.0.1'): return self.send_error(403)
        if body[:3] != bytes([0xFF, 0xD8, 0xFF]): return self.send_error(400)   # (a JPEG only)
        d = os.path.join(ROOT, 'photos'); os.makedirs(d, exist_ok=True)
        name = 'zenonia_%s.jpg' % time.strftime('%Y%m%d-%H%M%S'); f = os.path.join(d, name); i = 2
        while os.path.exists(f): f = os.path.join(d, name[:-4] + '_%d.jpg' % i); i += 1
        with open(f, 'wb') as o: o.write(body)
        out = os.path.basename(f).encode()
        self.send_response(200); self.send_header('Content-Type', 'text/plain'); self.send_header('Content-Length', str(len(out))); self.end_headers(); self.wfile.write(out)


import threading, time
ROOMS, NET_LOCK, NET_IPS = {}, threading.Lock(), None
INV_PAIRS = {}   # (pairs kept apart after a cross back: (cid, cid) sorted -> {until, done}, /net/invpair)
INV_SEEKERS = {}   # (the invaders' line: sid -> {lv, since, seen, not}, /net/invfind)
RAID_X, RAID_KEY = 4, 'zch_raidrec_x4'
RAIDREC = None   # (the fastest online raid clears, this week and ever: /net/raidrec, loaded on first use)
SHARES = {}   # (moving a hero: code -> (profile bytes, expiry), _save /save/share)
SAVE_LOCK = threading.Lock()
LIVE, LIVE_WINDOW, LIVE_MAX = {}, 600, 20000   # (playing now: hashed id -> last heard; 10 minutes; at most this many kept)
def live_mark(h):
    now = time.time(); LIVE[h] = now
    if len(LIVE) > LIVE_MAX:
        for k in [k for k, t in LIVE.items() if now - t > LIVE_WINDOW]: LIVE.pop(k, None)
CLICKS_CACHE, CLICKS_CACHE_V = 60, []   # (GET /stats/clicks: [time, play, download] kept 60 s)
def live_count():
    now = time.time()
    for k in [k for k, t in LIVE.items() if now - t > LIVE_WINDOW]: LIVE.pop(k, None)
    return len(LIVE)
STATS_MEM = {}   # (player count on a PC: day key -> set of hashed ids; the hosted server keeps them in Upstash)
CLOUD_LAST, CLOUD_MAX = {}, 400 << 10   # (online backups: when each code last saved; the biggest hero accepted, 400 KB)
MARKET_LOCK, MARKET_DAYS, MARKET_MAX = threading.Lock(), 7, 20   # (the market board: one change at a time; listings last a week; 20 each)
MARKET_ALL, MARKET_POSTS = 600, {}   # (2026-11-20: at most 600 listings on the board; each address's recent post times)
# A7 (2026-11-27): per player and per address limits (kept in memory: a restart forgets them), the price cap (x times a shop's
# price for the item, never under MARKET_PRICE_MIN), the gold one hero may spend or earn on the market in a day, and how
# long a listed item is remembered so the very same one can't be listed again
MARKET_RATE, MARKET_CALLS, MARKET_POSTS_DAY, MARKET_IP_GOLD = {}, 120, 40, {}
MARKET_PRICE_K, MARKET_PRICE_MIN, MARKET_DAY_GOLD = 100, 20000, 5000000
MARKET_SEEN_DAYS, MARKET_SEEN_MAX = 14, 6000


# A SAFER MARKET (2026-11-20; js/marketcheck.js has the game's own, finer check). The server only knows the item's SHAPE, which is
# enough to keep out anything that could break the buyer's save: plain data (no deeper than 6, no list over 12, no more than 40
# keys, short strings, whole JSON under 12 KB), a rank 0-9, a card with a species name or a fusion of 2-4 such cards, and gear
# with a real slot and a stats table of plain numbers 0-100000.
def market_item_ok(kind, it):
    import json
    try: n = len(json.dumps(it))
    except Exception: return False
    if n > 12000: return False
    def plain(v, d=0):
        if d > 6: return False
        if v is None or isinstance(v, bool): return True
        if isinstance(v, (int, float)): return v == v and abs(v) < 1e9
        if isinstance(v, str): return len(v) <= 80
        if isinstance(v, list): return len(v) <= 12 and all(plain(x, d + 1) for x in v)
        if isinstance(v, dict): return len(v) <= 40 and all(isinstance(k, str) and len(k) <= 40 and k not in ('__proto__', 'constructor', 'prototype') and plain(x, d + 1) for k, x in v.items())
        return False
    rank = lambda t: isinstance(t, int) and not isinstance(t, bool) and 0 <= t <= 9
    def card(c, d=0):
        if not isinstance(c, dict) or not rank(c.get('tier')): return False
        f = c.get('fusion')
        if f: return d < 3 and isinstance(f, list) and 2 <= len(f) <= 4 and isinstance(c.get('name'), str) and all(card(x, d + 1) for x in f)
        return isinstance(c.get('sp'), str) and 0 < len(c['sp']) <= 12
    if not plain(it): return False
    if kind == 'card': return card(it)
    st = it.get('stats')
    return it.get('slot') in ('head', 'body', 'weapon', 'accessory', 'boots', 'trinket') and rank(it.get('tier')) and isinstance(st, dict) and         all(isinstance(v, (int, float)) and not isinstance(v, bool) and 0 <= v <= 100000 for v in st.values())


def market_name(v, dflt='hero'):   # a hero's name on the board: printable, 24 letters at most
    s = ''.join(ch for ch in str(v or '') if ch.isprintable())[:24].strip()
    return s or dflt


# LIST2 item 19 (2026-11-28): THE RANKING BOARD'S CHECKS. Per address (memory only): lists a minute, posts a minute and a day,
# and new heroes a day. Each finish line keeps its best RANK_KEEP entries, so the board (one Upstash key) stops growing.
RANK_LIST_MIN, RANK_POST_MIN, RANK_POST_DAY, RANK_NEW_DAY, RANK_KEEP = 60, 30, 1000, 40, 300   # (posts 6 and 30, new heroes 5 until 2026-12-30: every hero on the rankings goes up by themselves, and phones on one carrier share an address)
# the hunters board (2026-12-02): posts a minute and a day per address, the most heroes kept, wins at most, and how far one post
# may jump past the last (a player sharing for the first time sends their whole count, so the first post may be any number)
INVB_POST_MIN, INVB_POST_DAY, INVB_KEEP, INVB_WINS_MAX, INVB_STEP = 12, 1000, 300, 100000, 20
RANK_DAYS_MAX = 3660   # (ten years: older than the game, but never absurd)
RANK_PLAY_MIN = 15 * 60000   # (no finish line is reached in under a quarter of an hour of play)
RANK_DAY_MS, RANK_DAY_SLACK = 86400000, 2 * 3600000   # (play time fits in its calendar days; two hours spare for clock changes)
# (the small bad-word list: the first anywhere in a name, the second only as a whole word, so "Grape" or "Hancock" stay fine)
RANK_BAD = ('fuck', 'shit', 'nigger', 'nigga', 'faggot', 'whore', 'porn', 'hitler', 'asshole')
RANK_BAD_WORD = ('cunt', 'bitch', 'slut', 'rape', 'penis', 'vagina', 'nazi', 'retard', 'dick', 'cock', 'pussy', 'sex', 'fag', 'twat')
RANK_LEET = str.maketrans({ '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i' })


def rank_name(v, dflt='Hero', most=24):   # a name on the board: letters (any language), digits, spaces and a little punctuation
    s = ''.join(' ' if ch.isspace() else ch for ch in str(v or '') if ch.isalnum() or ch.isspace() or ch in "-_.'!?&")
    s = ' '.join(s.split())[:most].strip()
    return s or dflt


def rank_rude(s):   # True for a name with a word from the small list in it (spaces, punctuation and number-letters don't hide it)
    low = s.lower().translate(RANK_LEET); flat = ''.join(ch for ch in low if ch.isalpha())
    words = set(''.join(ch if ch.isalpha() else ' ' for ch in low).split())
    return any(w in flat for w in RANK_BAD) or any(w in words for w in RANK_BAD_WORD)


def rank_entry(req):   # a posted result -> its clean fields, or the words saying why it was turned down
    rid = req.get('rid')
    if not isinstance(rid, str) or not (8 <= len(rid) <= 40) or not all(ch.isascii() and (ch.isalnum() or ch in '-_') for ch in rid): return 'bad entry'
    days, pm = req.get('days'), req.get('playMs')
    if not isinstance(days, int) or isinstance(days, bool) or not (1 <= days <= RANK_DAYS_MAX): return 'bad entry'
    if not isinstance(pm, (int, float)) or isinstance(pm, bool) or pm != pm or not (0 <= pm <= RANK_DAYS_MAX * RANK_DAY_MS): return 'bad entry'
    if pm < RANK_PLAY_MIN: return 'Results under 15 minutes of play are not counted'
    est = bool(req.get('est'))
    # more play than the days can hold (a first day noted too late, a changed clock): the days are raised to fit, never in the hero's favour
    if pm > days * RANK_DAY_MS + RANK_DAY_SLACK:
        est = True
        days = min(RANK_DAYS_MAX, -(-int(pm - RANK_DAY_SLACK) // RANK_DAY_MS))
    name, cls = rank_name(req.get('name')), rank_name(req.get('cls'), '', 16)
    if rank_rude(name): return 'Please share with a kinder hero name'
    if rank_rude(cls): cls = ''
    return { 'rid': rid, 'days': days, 'playMs': int(pm), 'est': est, 'name': name, 'cls': cls, 'rg': rank_rg(req) }


def rank_rg(req):   # (2026-12-22, raid update item 10) how many times a hero has regressed: their name shows in pearl on the boards
    rg = req.get('rg')
    return rg if isinstance(rg, int) and not isinstance(rg, bool) and 0 < rg <= 999 else 0


def rank_trim(R):   # each finish line keeps its best RANK_KEEP (fewest days, then least play)
    for line, L in R.items():
        if isinstance(L, dict) and len(L) > RANK_KEEP:
            drop = sorted(L.items(), key=lambda kv: (kv[1].get('days') or 0, kv[1].get('playMs') or 0))[RANK_KEEP:]
            for k, _ in drop: del L[k]   # (in place: the caller still holds this line's dict)


RANK_LINES = ('story', 'lv100', 'ch6')


# VISITING WORLDS (2026-12-26): what /net/vis* and /visit/* share
VIS_BODY, VIS_HERO, VIS_KEEP, VIS_ECHOES, VIS_MAIL = 40 << 10, 28 << 10, 60 * 86400, 500, 20   # (bytes in a call, in a hero; an echo's life; how many echoes; gifts waiting)
VIS_KEYS = ('cls', 'look', 'lv', 'gear', 'eq', 'cards', 'deck', 'spells', 'fusion', 'attr', 'layerChoice', 'home', 'relics', 'pedestals', 'title')
VIS_LOCK = threading.Lock()


def vis_id(k):   # a hunter's public id from their secret, or None
    import hashlib
    if not isinstance(k, str) or not 20 <= len(k) <= 40 or not all(ch.isascii() and ch.isalnum() for ch in k): return None
    return hashlib.sha256(('zenonia-visit:' + k).encode()).hexdigest()[:16]


def vis_ids(L):   # a list of public ids, checked
    return [i for i in (L if isinstance(L, list) else [])[:60] if isinstance(i, str) and len(i) == 16 and all(ch in '0123456789abcdef' for ch in i)]


def vis_name(v):
    s = rank_name(v, 'A hunter'); return 'A hunter' if rank_rude(s) else s


def vis_open(now):   # the rooms a visitor may walk into right now (NET_LOCK held)
    def held(V): return V.get('held') and now - V['held'][0] < 12
    return [(k, v) for k, v in ROOMS.items() if v.get('vis') and v['vis']['open'] and now - v.get('hseen', v['seen']) < 8 and not held(v['vis']) and not any(now - g['seen'] < 20 for g in v['guests'].values())]


def vis_hero(p):   # an echo's hero: only the parts that are drawn or fought with, plain and small, with a kind name; None when it isn't one
    import json
    if not isinstance(p, dict): return None
    p = { k: p[k] for k in VIS_KEYS if k in p }
    def plain(v, d=0):
        if d > 7: return False
        if v is None or isinstance(v, bool): return True
        if isinstance(v, (int, float)): return abs(v) < 1e13
        if isinstance(v, str): return len(v) <= 80
        if isinstance(v, list): return len(v) <= 120 and all(plain(x, d + 1) for x in v)
        return isinstance(v, dict) and len(v) <= 120 and all(len(k) <= 40 and k not in ('__proto__', 'constructor', 'prototype') and plain(x, d + 1) for k, x in v.items())
    whole = lambda v, a, b: isinstance(v, int) and not isinstance(v, bool) and a <= v <= b
    if not plain(p) or not whole(p.get('cls'), 0, 63) or not whole(p.get('lv'), 1, 999) or not isinstance(p.get('look'), dict): return None
    if not isinstance(p.get('gear', []), list) or not isinstance(p.get('cards', []), list) or not isinstance(p.get('home', {}), dict): return None
    p['look']['name'] = vis_name(p['look'].get('name'))
    return p if len(json.dumps(p)) <= VIS_HERO else None


class VisStore:
    """Echoes and waiting gifts: in Upstash on the hosted server, in one file on a PC."""
    def __init__(self, port): self.f = os.path.join(ROOT, 'saves', 'visit_%d.json' % port)

    def _file(self, fn):   # fn(data) -> its answer; what it changed is written back
        import json
        with VIS_LOCK:
            try: D = json.loads(open(self.f, 'rb').read())
            except (OSError, ValueError): D = {}
            D.setdefault('echo', {}); D.setdefault('mail', {}); was = json.dumps(D); r = fn(D); now = json.dumps(D)
            if now != was:
                os.makedirs(os.path.dirname(self.f), exist_ok=True)
                with open(self.f + '.tmp', 'w', encoding='utf-8', newline='') as o: o.write(now)
                os.replace(self.f + '.tmp', self.f)
            return r

    @staticmethod
    def _pairs(v):   # HRANDFIELD ... WITHVALUES: [id, echo, id, echo, ...]
        import json
        L = []
        for i in range(0, len(v or []) - 1, 2):
            try: L.append((v[i], json.loads(v[i + 1])))
            except ValueError: pass
        return L

    def echo_put(self, i, e):
        import json
        if not KV_URL:
            def put(D):
                D['echo'][i] = e
                while len(D['echo']) > VIS_ECHOES: D['echo'].pop(min(D['echo'], key=lambda k: D['echo'][k].get('at') or 0))
            return self._file(put)
        # (full: the oldest of a few picked at random makes room)
        if kv(['HSET', 'zch_vecho', i, json.dumps(e, ensure_ascii=False, separators=(',', ':'))]) and (kv(['HLEN', 'zch_vecho']) or 0) > VIS_ECHOES:
            L = [x for x in self.echo_some(8) if x[0] != i]
            if L: self.echo_del(min(L, key=lambda x: x[1].get('at') or 0)[0])

    def echo_del(self, i):
        if KV_URL: kv(['HDEL', 'zch_vecho', i])
        else: self._file(lambda D: D['echo'].pop(i, None))

    def echo_get(self, i):
        import json
        if not KV_URL: return self._file(lambda D: D['echo'].get(i))
        v = kv(['HGET', 'zch_vecho', i]); return json.loads(v) if v else None

    def echo_some(self, n):
        import random
        if KV_URL: return self._pairs(kv(['HRANDFIELD', 'zch_vecho', str(n), 'WITHVALUES']))
        def some(D): L = list(D['echo'].items()); random.shuffle(L); return L[:n]
        return self._file(some)

    def mail_put(self, i, m):
        import json
        if not KV_URL:
            def put(D): D['mail'][i] = (D['mail'].get(i, []) + [m])[-VIS_MAIL:]
            return self._file(put)
        k = 'zch_vmail:' + i
        kv(['RPUSH', k, json.dumps(m, ensure_ascii=False, separators=(',', ':'))]); kv(['LTRIM', k, str(-VIS_MAIL), '-1']); kv(['EXPIRE', k, str(30 * 86400)])

    def mail_get(self, i):
        import json
        if not KV_URL: return self._file(lambda D: D['mail'].get(i, []))
        return [json.loads(x) for x in kv(['LRANGE', 'zch_vmail:' + i, '0', '-1']) or []]

    def mail_drop(self, i, n):
        if KV_URL: return kv(['LTRIM', 'zch_vmail:' + i, str(n), '-1'])
        def drop(D):
            D['mail'][i] = D['mail'].get(i, [])[n:]
            if not D['mail'][i]: D['mail'].pop(i)
        self._file(drop)


# OTHER HUNTERS (2026-12-26, js/crowd.js): what /crowd/* keeps. In memory, and every CROWD_SAVE seconds what changed goes to Upstash
# (or saves/crowd_<port>.json on a PC). Numbers a hunter sends are running totals, so a restart loses nothing for good:
#   goal    monsters everyone defeated this week: zch_cgoal2:WEEK, only ever added to · target: what the week asks for
#   WORLD DAMAGE (2026-12-30, js/worlddmg.js): wtot, every hunter's damage added up since the first day: zch_wdmg2, only ever added to ·
#   (2026-12-30, the user: "Yes, fix and start at 0": both began again under new names, zch_wdmg2 and zch_cgoal2:WEEK, because the same
#           damage had been sent many times over. The old zch_wdmg, 1.9 million, and zch_cgoal:WEEK stay as they were)
#           who  the hunters who added to this week's bar: a set zch_cwho:WEEK. 'took' in a sync's answer: these numbers are counted now
#   league  zch_clg:WEEK, a hash id -> {g, n, c, l, p}: groups of 20 by rank, in the order they came
#   notes   zch_cnotes, a hash uid -> {i, n, a, x, y, t, at, th} · love  zch_clove, a hash id -> {w, t} (waves, thanks, not yet told)
#   guides  zch_cguides, a hash id -> {p, at} · ghosts  zch_cghosts, one value: the last CROWD_GHOSTS hunters who share theirs
CROWD_RATE = { 'sync': 90, 'boss': 400, 'note': 12, 'notes': 120, 'thank': 40, 'gift': 12, 'guide': 12, 'last': 12, 'dmg': 40 }   # (an hour; dmg: a minute)
CROWD_SAVE, CROWD_GHOSTS, CROWD_NOTES, CROWD_GUIDES, CROWD_GROUP, CROWD_TIERS = int(os.environ.get('ZCH_CROWD_SAVE') or 120), 160, 500, 60, 20, 6
CROWD_LOCK, CROWD = threading.RLock(), {}
WDMG_CALL, WDMG_TOP = 10 ** 12, 9 * 10 ** 18   # (the most one message may add, and the most the database can count to)
WDMG_LIVE, WDMG_LIVE_KILLS, WDMG_LIVE_GAP = WDMG_CALL // 8, 250, 5   # (2026-12-31, live: a /crowd/dmg may add an eighth of a sync's, once in 5 seconds, so no more in all than 40 s of a sync)
CROWD_DO = ('hunt', 'boss', 'farm', 'fish', 'town', 'summon', 'cave', 'rest')


def crowd_week(now): return int((now / 86400 + 3) // 7)   # (weeks turn on Monday, UTC)


def crowd_look(v):   # how a hero looks: small plain values only
    if not isinstance(v, dict): return {}
    return { k: x for k, x in list(v.items())[:24] if isinstance(k, str) and len(k) <= 20 and k != 'name' and k not in ('__proto__', 'constructor', 'prototype') and (isinstance(x, bool) or (isinstance(x, (int, float)) and abs(x) < 1e6) or (isinstance(x, str) and len(x) <= 24)) }


def crowd_int(v, a, b, d=0): return max(a, min(b, int(v))) if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v and abs(v) < 1e15 else d


def crowd_area(v): return v if isinstance(v, str) and 1 <= len(v) <= 24 and all(ch.isascii() and (ch.isalnum() or ch in '-_@:') for ch in v) else None


def crowd_hash(key):
    import json
    v, D = kv(['HGETALL', key]) or [], {}
    for i in range(0, len(v) - 1, 2):
        try: D[v[i]] = json.loads(v[i + 1])
        except ValueError: pass
    return D


def crowd_mem(port, now):   # this server's memory, read from the store the first time and when the week turns
    import json
    C, wk = CROWD.get(port), crowd_week(now)
    if C is None:
        C = { 'port': port, 'wk': 0, 'ghosts': {}, 'notes': {}, 'love': {}, 'guides': {}, 'lg': {}, 'goals': {}, 'targets': {}, 'add': 0, 'wtot': 0, 'wadd': 0, 'who': {}, 'dirty': {}, 'boss': {}, 'old': {} }
        if KV_URL: C['notes'], C['love'] = crowd_hash('zch_cnotes'), crowd_hash('zch_clove'); g = kv(['GET', 'zch_cghosts']); C['ghosts'] = json.loads(g) if g else {}; C['wtot'] = int(kv(['GET', 'zch_wdmg2']) or 0)
        else:
            try: C.update({ k: v for k, v in json.loads(open(crowd_file(port), 'rb').read()).items() if k in ('ghosts', 'notes', 'love', 'guides', 'lg', 'goals', 'targets', 'wtot', 'who') })
            except (OSError, ValueError): pass
        CROWD[port] = C; threading.Thread(target=crowd_keep, args=(port,), daemon=True).start()
    if C['wk'] != wk:
        if C['wk']: crowd_save(C)   # (the old week's last numbers first)
        w, last = str(wk), str(wk - 1)
        if KV_URL:
            C['lg'] = { w: crowd_hash('zch_clg:' + w) }; C['goals'] = { w: int(kv(['GET', 'zch_cgoal2:' + w]) or 0) }; before = int(kv(['GET', 'zch_cgoal2:' + last]) or 0); C['who'] = { w: { i: 1 for i in kv(['SMEMBERS', 'zch_cwho:' + w]) or [] } }
        else: before = C['goals'].get(last, 0); C['lg'].setdefault(w, {}); C['goals'].setdefault(w, 0); C['who'].setdefault(w, {})
        # (what the week asks for: a little more than the last one brought, so few hunters or many can reach it)
        C['targets'] = { w: max(3000, min(5000000, int(round(before * 1.1, -2)))) if before else 5000 }; C['wk'] = wk
        for k in ('lg', 'goals', 'who'):
            for o in [o for o in C[k] if int(o) < wk - 3]: C[k].pop(o)
    return C


def crowd_file(port): return os.path.join(ROOT, 'saves', 'crowd_%d.json' % port)


def crowd_save(C):
    import json
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    with CROWD_LOCK:
        D, C['dirty'] = C['dirty'], {}; add, C['add'] = C['add'], 0; wadd, C['wadd'] = C['wadd'], 0; w = str(C['wk'])
        if not D and not add and not wadd: return
        if not KV_URL:
            os.makedirs(os.path.dirname(crowd_file(C['port'])), exist_ok=True); tmp = crowd_file(C['port']) + '.tmp'
            with open(tmp, 'w', encoding='utf-8', newline='') as o: o.write(J({ k: C[k] for k in ('ghosts', 'notes', 'love', 'guides', 'lg', 'goals', 'targets', 'wtot', 'who') }))
            os.replace(tmp, crowd_file(C['port'])); return
        cmds = []
        for kind, key, src in (('lg', 'zch_clg:' + w, C['lg'].get(w, {})), ('notes', 'zch_cnotes', C['notes']), ('love', 'zch_clove', C['love'])):
            put, cut = [], []
            for i in D.get(kind, ()):
                if i in src: put += [i, J(src[i])]
                else: cut.append(i)
            if put: cmds.append(['HSET', key, *put])
            if cut: cmds.append(['HDEL', key, *cut])
        if D.get('lg') and C.get('exp') != w: C['exp'] = w; cmds.append(['EXPIRE', 'zch_clg:' + w, str(24 * 86400)]); cmds.append(['EXPIRE', 'zch_cgoal2:' + w, str(24 * 86400)])
        if D.get('who'): cmds.append(['SADD', 'zch_cwho:' + w, *sorted(D['who'])]); cmds.append(['EXPIRE', 'zch_cwho:' + w, str(24 * 86400)])
        if D.get('ghosts'): cmds.append(['SET', 'zch_cghosts', J(C['ghosts'])])
    try:   # (outside the lock: a slow database never holds a player up)
        if add: kv(['INCRBY', 'zch_cgoal2:' + w, str(add)]); add = 0
        if wadd: kv(['INCRBY', 'zch_wdmg2', str(wadd)]); wadd = 0
        for c in cmds: kv(c)
    except Exception as e:
        print('crowd not saved:', e, flush=True)
        with CROWD_LOCK:   # (tried again next time)
            C['wadd'] += wadd
            if str(C['wk']) == w: C['add'] += add
            for k, L in D.items(): C['dirty'].setdefault(k, set()).update(L)


def crowd_keep(port):
    while True:
        time.sleep(CROWD_SAVE)
        try: crowd_save(CROWD[port])
        except Exception as e: print('crowd', e, flush=True)


def crowd_rows(L, g):   # one group's table, most points first
    return sorted(((i, e) for i, e in L.items() if e.get('g') == g), key=lambda x: (-x[1].get('p', 0), x[1].get('at', 0)))


def crowd_call(port, what, me, q, now):
    import json, random
    S = VisStore(port); on = q.get('on') is True; name = vis_name(q.get('name')); cls = crowd_int(q.get('cls'), 0, 63); lv = crowd_int(q.get('lv'), 1, 999, 1)
    if what == 'guide' and KV_URL and q.get('find'):   # (whole heroes: read a few straight from the database, never kept in memory)
        L = [(i, e) for i, e in S._pairs(kv(['HRANDFIELD', 'zch_cguides', '4', 'WITHVALUES'])) if i != me]
        if not L: return { 'err': 'none' }, 404
        i, e = random.choice(L); return { 'id': i, 'p': e['p'] }
    if what == 'last':
        wk = crowd_int(q.get('wk'), 0, 10 ** 6)
        if not crowd_week(now) - 3 <= wk < crowd_week(now): return { 'err': 'none' }, 404
        with CROWD_LOCK:
            C = crowd_mem(port, now); L = C['lg'].get(str(wk)) or C['old'].get(wk)
        if L is None:
            L = crowd_hash('zch_clg:%d' % wk) if KV_URL else {}
            with CROWD_LOCK: C['old'] = { wk: L }
        if me not in L: return { 'err': 'none' }, 404
        R = crowd_rows(L, L[me]['g']); return { 'place': [i for i, _ in R].index(me) + 1, 'of': len(R), 'p': L[me].get('p', 0) }
    if what == 'gift':
        to = q.get('to')
        if vis_ids([to]) != [to] or to == me: return { 'err': 'bad gift' }, 400
        e = S.echo_get(to)
        if e and me in (e.get('blk') or []): return { 'err': 'none' }, 404
        with MARKET_LOCK:
            if not market_rate('crowd_day', me, now, 72000, 5): return { 'err': 'That was the last gift for today' }, 429
            if not market_rate('crowd_to', to, now, 72000, 10): return { 'err': 'Their mailbox is full today' }, 429
            if not market_rate('vis_gift', me + to, now, 72000, 1): return { 'err': 'You left them something today already' }, 429
        S.mail_put(to, { 'u': gen_id(), 'by': me, 'name': name, 'lv': lv, 'cls': cls, 'i': 'coin', 'n': 0, 'at': int(now * 1000) }); return { 'ok': 1 }
    if what == 'guide' and q.get('done'):
        to = q.get('done')
        if vis_ids([to]) != [to] or to == me: return { 'err': 'bad guide' }, 400
        with MARKET_LOCK:
            if not market_rate('crowd_grown', me, now, 86400 * 30, 1): return { 'ok': 1 }   # (a hero has one guide)
        S.mail_put(to, { 'u': gen_id(), 'by': me, 'name': name, 'lv': lv, 'cls': cls, 'i': 'guide', 'n': 0, 'at': int(now * 1000) }); return { 'ok': 1 }
    if what == 'guide':
        if q.get('off'):
            if KV_URL: kv(['HDEL', 'zch_cguides', me])
            else:
                with CROWD_LOCK: C = crowd_mem(port, now); C['guides'].pop(me, None); C['dirty'].setdefault('guides', set()).add(me)
            return { 'ok': 1 }
        if q.get('find'):
            with CROWD_LOCK: L = [(i, e) for i, e in crowd_mem(port, now)['guides'].items() if i != me]
            if not L: return { 'err': 'none' }, 404
            i, e = random.choice(L); return { 'id': i, 'p': e['p'] }
        p = vis_hero(q.get('p'))
        if not p or p['lv'] < 30: return { 'err': 'bad hero' }, 400
        p.pop('home', None); e = { 'at': int(now), 'p': p }
        if KV_URL:
            kv(['HSET', 'zch_cguides', me, json.dumps(e, ensure_ascii=False, separators=(',', ':'))])
            if (kv(['HLEN', 'zch_cguides']) or 0) > CROWD_GUIDES:
                L = [x for x in S._pairs(kv(['HRANDFIELD', 'zch_cguides', '8', 'WITHVALUES'])) if x[0] != me]
                if L: kv(['HDEL', 'zch_cguides', min(L, key=lambda x: x[1].get('at') or 0)[0]])
        else:
            with CROWD_LOCK: C = crowd_mem(port, now); C['guides'][me] = e; C['dirty'].setdefault('guides', set()).add(me)
        return { 'ok': 1 }
    with CROWD_LOCK:
        C = crowd_mem(port, now); w = str(C['wk']); mark = lambda k, i: C['dirty'].setdefault(k, set()).add(i)
        if what == 'boss':   # the hour's boss: its health is one share for the first hunter and 0.6 for each one more; what each has done is a running total
            h = int(now // 3600)
            if C['boss'].get('h') != h: C['boss'] = { 'h': h, 'who': {}, 'down': 0 }
            B = C['boss']; f = q.get('f'); f = max(0.0, min(1.0, float(f))) if isinstance(f, (int, float)) and not isinstance(f, bool) and f == f else 0.0
            E = B['who'].get(me)
            if not E:
                if B['down'] or now % 3600 > 960 or len(B['who']) >= 300: return { 'h': h, 'down': bool(B['down']), 'late': True, 'n': len(B['who']) }
                E = B['who'][me] = { 'f': 0.0, 't0': now, 'n': '' }
            E['f'] = max(E['f'], min(f, 0.1 + (now - E['t0']) / 25)); E['at'] = now   # (nobody can bring it down in one message)
            if on: E.update(n=name, c=cls, k=crowd_look(q.get('look')))
            need = 1 + 0.6 * (len(B['who']) - 1); s = sum(x['f'] for x in B['who'].values())
            if s >= need * 0.999 and not B['down']: B['down'] = int(now)
            R = [x for i, x in B['who'].items() if i != me and x.get('n') and now - x.get('at', 0) < 40][:6]
            return { 'h': h, 'left': 0 if B['down'] else round(max(0.0, 1 - s / need), 4), 'need': need, 'down': bool(B['down']), 'n': len(B['who']), 'who': [{ 'n': x['n'], 'c': x['c'], 'k': x['k'] } for x in R] }
        if what == 'notes':
            a = crowd_area(q.get('area')); L = [(u, N) for u, N in C['notes'].items() if N['a'] == a and N['i'] not in set(vis_ids(q.get('blk')))]
            L.sort(key=lambda x: -(x[1].get('th', 0) * 86400 + x[1]['at'])); return { 'list': [{ 'u': u, 'n': N['n'], 'x': N['x'], 'y': N['y'], 't': N['t'], 'th': N.get('th', 0), 'me': N['i'] == me } for u, N in L[:6]] }
        if what == 'note':
            a, t = crowd_area(q.get('area')), q.get('t')
            if not on or not a or not isinstance(t, int) or isinstance(t, bool) or not 0 <= t < 64: return { 'err': 'bad note' }, 400
            for u in [u for u, N in C['notes'].items() if (N['i'] == me and N['a'] == a) or now - N['at'] > 45 * 86400]: C['notes'].pop(u); mark('notes', u)   # (one note of yours in an area)
            here = sorted((u for u, N in C['notes'].items() if N['a'] == a), key=lambda u: C['notes'][u].get('th', 0) * 86400 + C['notes'][u]['at'])
            for u in here[:max(0, len(here) - 23)]: C['notes'].pop(u); mark('notes', u)
            if len(C['notes']) >= CROWD_NOTES: u = min(C['notes'], key=lambda u: C['notes'][u]['at']); C['notes'].pop(u); mark('notes', u)
            frac = lambda v: round(max(0.0, min(1.0, float(v))), 3) if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v else 0.5
            u = gen_id(); C['notes'][u] = { 'i': me, 'n': name, 'a': a, 'x': frac(q.get('fx')), 'y': frac(q.get('fy')), 't': t, 'at': int(now), 'th': 0 }; mark('notes', u); return { 'ok': 1, 'u': u }
        if what == 'thank':
            k, i = q.get('kind'), q.get('id'); N = C['notes'].get(i) if k == 'note' and isinstance(i, str) else None; to = N['i'] if N else i if k == 'ghost' and vis_ids([i]) == [i] and i in C['ghosts'] else None
            if not to or to == me: return { 'err': 'none' }, 404
            with MARKET_LOCK:
                if not market_rate('crowd_love', me + str(i), now, 72000, 1): return { 'ok': 1 }
            if N: N['th'] = N.get('th', 0) + 1; mark('notes', i)
            E = C['love'].setdefault(to, { 'w': 0, 't': 0 }); E['t' if N else 'w'] += 1; mark('love', to)
            if len(C['love']) > 3000: o = next(iter(C['love'])); C['love'].pop(o); mark('love', o)
            return { 'ok': 1 }
        # sync, and dmg: the counters alone
        live = what == 'dmg'; kills, dmg = crowd_int(q.get('kills'), 0, WDMG_LIVE_KILLS if live else 2000), crowd_int(q.get('dmg'), 0, WDMG_LIVE if live else WDMG_CALL)
        if live and not kills and not dmg: fresh = True   # (only reading)
        else:
            with MARKET_LOCK: fresh = market_rate('crowd_live', me, now, WDMG_LIVE_GAP - 0.5, 1) if live else market_rate('crowd_kills', me, now, 40, 1)
        if kills and fresh:
            C['goals'][w] = C['goals'].get(w, 0) + kills; C['add'] += kills
            if me not in C['who'].setdefault(w, {}): C['who'][w][me] = 1; mark('who', me)
        dmg = min(dmg, WDMG_TOP - C['wtot']) if fresh else 0   # (world damage: every hunter's, sharing or not; a number, no name)
        if dmg > 0: C['wtot'] += dmg; C['wadd'] += dmg
        if live: return { 'wk': C['wk'], 'goal': C['goals'].get(w, 0), 'target': C['targets'].get(w, 5000), 'wdmg': C['wtot'], 'helpers': len(C['who'].get(w, {})), 'took': bool(fresh) }
        G, a, blk = C['ghosts'], crowd_area(q.get('area')), set(vis_ids(q.get('blk')))
        if on and a:
            G.pop(me, None); G[me] = { 'n': name, 'c': cls, 'l': lv, 'k': crowd_look(q.get('look')), 'a': a, 'd': q.get('do') if q.get('do') in CROWD_DO else 'rest', 'at': int(now), 'blk': vis_ids(q.get('blk'))[:20] }; mark('ghosts', me)
            while len(G) > CROWD_GHOSTS: G.pop(next(iter(G)))
        elif not on and me in G: G.pop(me); mark('ghosts', me)
        L = C['lg'].setdefault(w, {}); lg = None
        if on:
            E, pts = L.get(me), crowd_int(q.get('pts'), 0, 8400)
            if not E and pts > 0:   # (their first points of the week put them in a group of their rank: the newest one with room)
                t = crowd_int(q.get('tier'), 0, CROWD_TIERS - 1); n = {}
                for x in L.values(): n[x['g']] = n.get(x['g'], 0) + 1
                mine = [g for g in n if g.startswith('%d-' % t)]; room = [g for g in mine if n[g] < CROWD_GROUP]
                E = L[me] = { 'g': room[-1] if room else '%d-%d' % (t, len(mine)), 'p': 0, 'at': int(now) }
            if E:
                most = 1200 * (int(now // 86400 + 3) % 7 + 1)   # (a day's points have an end, so do a cheater's)
                p = max(E['p'], min(pts, most))
                if p != E['p'] or E.get('n') != name or E.get('l') != lv: E.update(n=name, c=cls, l=lv, p=p, at=int(now) if p != E['p'] else E['at']); mark('lg', me)
        elif me in L: L.pop(me); mark('lg', me)
        if me in L: lg = { 't': int(L[me]['g'].split('-')[0]), 'rows': [{ 'n': x['n'], 'c': x['c'], 'l': x['l'], 'p': x['p'], 'id': i, **({ 'me': 1 } if i == me else {}) } for i, x in crowd_rows(L, L[me]['g'])] }
        near = [(i, g) for i, g in G.items() if i != me and i not in blk and me not in g.get('blk', [])]; here = [x for x in near if x[1]['a'] == a]
        random.shuffle(here); rest = [x for x in near if x[1]['a'] != a]; random.shuffle(rest); love = C['love'].pop(me, None)
        if love: mark('love', me)
        r = { 'id': me, 't': int(now * 1000), 'wk': C['wk'], 'goal': C['goals'].get(w, 0), 'target': C['targets'].get(w, 5000), 'wdmg': C['wtot'], 'helpers': len(C['who'].get(w, {})), 'took': bool(fresh), 'league': lg, 'love': love, 'on': sum(1 for g in G.values() if now - g['at'] < 180),
              'ghosts': [{ 'id': i, 'n': g['n'], 'c': g['c'], 'l': g['l'], 'k': g['k'], 'd': g['d'], 'at': g['at'], 'here': g['a'] == a } for i, g in (here + rest)[:6]] }
    with NET_LOCK: r['open'] = len(vis_open(now))
    return r


# (2026-12-19, tester: "I pressed share twice and it added a new entry instead of updating my score") the id used to live on the
# device only, so a hero shared from a new device, slot or cleared storage came back as a second row. The game now keeps the id in
# the save; this clears the rows already doubled: a row whose name and class match another's, and whose every line is also on that
# other row with the same days (the other has at least as many lines), is the same hero shared twice and is dropped.
def rank_dedupe(R):
    rows = {}
    for line in RANK_LINES:
        for rid, e in (R.get(line) or {}).items():
            if isinstance(e, dict): rows.setdefault(rid, {})[line] = e
    gone = set()
    for a, A in rows.items():
        for b, B in rows.items():
            if a == b or b in gone or len(B) < len(A): continue
            ea, eb = next(iter(A.values())), next(iter(B.values()))
            if (ea.get('name'), ea.get('cls')) != (eb.get('name'), eb.get('cls')): continue
            if all(line in B and B[line].get('days') == A[line].get('days') for line in A):
                if len(B) == len(A) and (max(e.get('at') or 0 for e in B.values()), b) < (max(e.get('at') or 0 for e in A.values()), a): continue
                gone.add(a); break
    for rid in gone:
        for line in RANK_LINES: (R.get(line) or {}).pop(rid, None)
    return bool(gone)


# ONE ID FOR LIFE (_rank_move): the rows of the ids in was go to rid, the better one kept where both have one. -> how many rows moved
def rank_join(R, rid, was):
    n = 0
    for line in RANK_LINES:
        L = R.get(line)
        if not isinstance(L, dict): continue
        for w in was:
            e = L.pop(w, None)
            if not isinstance(e, dict): continue
            n += 1; m = L.get(rid)
            if not m or (e.get('days') or 0, e.get('playMs') or 0) < (m.get('days') or 0, m.get('playMs') or 0): L[rid] = e
    return n


def score_join(S, rid, was):
    n = 0
    for board, L in S.items():
        if not isinstance(L, dict): continue
        low = board in SCORE_LOW; key = lambda e: ((e.get('n') or 0) if low else -(e.get('n') or 0), e.get('at') or 0)
        for w in was:
            e = L.pop(w, None)
            if not isinstance(e, dict): continue
            n += 1; m = L.get(rid)
            if not m or key(e) < key(m): L[rid] = e
    return n


def inv_join(L, rid, was):   # (the hunters board: the most of each count, never added up: they are copies of one hero)
    n = 0
    for w in was:
        e = L.pop(w, None)
        if not isinstance(e, dict): continue
        n += 1; m = L.get(rid)
        if not m: L[rid] = e; continue
        a, b = (e, m) if (e.get('at') or 0) > (m.get('at') or 0) else (m, e)
        L[rid] = { **b, **a, **{ k: max(e.get(k) or 0, m.get(k) or 0) for k in ('wins', 'dl', 'inv') } }
    return n


# /rank/off: the rows of these ids leave every line or board (the hunters' list is one flat board). -> how many went
def rank_gone(R, rid, was): return sum(1 for L in R.values() if isinstance(L, dict) for w in was if L.pop(w, None) is not None)
def inv_gone(L, rid, was): return sum(1 for w in was if L.pop(w, None) is not None)


def rank_journey(R):   # the three finish lines as one board: [(rid, row)], most lines reached, then fewest days to the last, then play
    J = {}
    for line in RANK_LINES:
        for rid, e in (R.get(line) or {}).items():
            if not isinstance(e, dict): continue
            j = J.setdefault(rid, { 'name': e.get('name'), 'cls': e.get('cls'), 'playMs': 0, '_at': 0 })
            if e.get('rg'): j['rg'] = max(j.get('rg') or 0, e.get('rg'))
            j[line] = { 'days': e.get('days') or 0, 'est': bool(e.get('est')) }
            j['playMs'] = max(j['playMs'], e.get('playMs') or 0)
            if (e.get('at') or 0) >= j['_at']: j['name'], j['cls'], j['_at'] = e.get('name'), e.get('cls'), e.get('at') or 0
    key = lambda j: (-sum(1 for l in RANK_LINES if l in j), max(j[l]['days'] for l in RANK_LINES if l in j), j['playMs'])
    rows = sorted(J.items(), key=lambda kv2: key(kv2[1]))
    for _, j in rows: j.pop('_at', None)
    return rows


# the score boards (2026-12-12): the most each may hold, and the least play time one step of it takes (a loose check: a number far
# beyond what that much play could earn is turned down). Each keeps its best SCORE_KEEP heroes.
SCORE_MAX = { 'asc': 100000, 'tower': 10000, 'arena': 1000000, 'book': 2000, 'farm': 10000, 'combo': 10 ** 12, 'dummy': 10 ** 12, 'rdmg': 10 ** 12, 'rtime': 3600000, 'rtime4': 3600000 }
SCORE_MS = { 'asc': 20000, 'tower': 15000, 'arena': 1000, 'book': 3000, 'farm': 2000, 'combo': 0, 'dummy': 0, 'rdmg': 0, 'rtime': 0, 'rtime4': 0 }
# (2026-12-22, raid update item 9: two online-raid boards in the POWER group. rdmg: the most damage one hero dealt in one raid fight;
# rtime: the fastest raid clear in ms, where LOWER is better (SCORE_LOW), and no clear is under RTIME_MIN.)
# (2026-12-23: rtime4 is the same board for the boss with four times the health; rtime is kept for games not updated yet)
SCORE_LOW = { 'rtime', 'rtime4' }
RTIME_MIN = 5000   # (2026-12-26: was 20 s; strong heroes clear the raid faster than that and could never share)
# (2026-12-25, the user: "for any damage in ranking can see the 3 cards they used to do that damage": js/rank.js rkCardsNow)
SCORE_CARDS = { 'combo', 'dummy', 'rdmg' }
def score_cards(L):   # the cards sent with a damage score: at most three, each a species id, a rank 0-9, Sunforged or not, and a merged card's parts
    def one(q):
        if not isinstance(q, dict) or not isinstance(q.get('s'), str) or not re.fullmatch(r'[A-Za-z0-9_]{1,24}', q['s']): return None
        t = q.get('t'); c = { 's': q['s'], 't': t if isinstance(t, int) and not isinstance(t, bool) and 0 <= t <= 9 else 0 }
        if q.get('u'): c['u'] = 1
        return c
    out = []
    for q in L[:3] if isinstance(L, list) else []:
        c = one(q)
        if not c: continue
        P = [p for p in map(one, q['f'][:6]) if p] if isinstance(q.get('f'), list) else []
        if len(P) > 1: c['f'] = P
        out.append(c)
    return out
SCORE_KEEP = 300
# RANKED SEASONS (2026-12-28, js/rankseason.js): one board a month, 'rs1' for January 2027 (UTC), 'rs0' for the time before. A board takes
# scores during its month and three days after (this server's clock decides); a closed one keeps its best SEASON_KEEP.
SEASON_KEEP, SEASON_GRACE = 100, 3 * 86400
def season_no(now):
    t = time.gmtime(now); return max(0, (t.tm_year - 2027) * 12 + t.tm_mon)
def season_board(board, now):   # 'rs3' -> 3, the coming season at the most; None: not a season's board
    m = re.fullmatch(r'(?:rs|ab)(0|[1-9]\d{0,3})', board); return int(m.group(1)) if m and int(m.group(1)) <= season_no(now) + 1 else None
def season_open(n, now): return n == season_no(now) or n == season_no(now - SEASON_GRACE)
def season_trim(S, now):
    for b, L in S.items():
        n = season_board(b, now)
        if n is not None and not season_open(n, now) and isinstance(L, dict) and len(L) > SEASON_KEEP:
            for k, _ in sorted(L.items(), key=lambda kv2: (-kv2[1].get('n', 0), kv2[1].get('at') or 0))[SEASON_KEEP:]: L.pop(k, None)


# (2026-12-25, the user: "I keep getting bad entries when sharing rank": a regressed hero, back under level 100 with their Ascension levels
# kept, was turned down; combo and raid damage hold more; and each refusal a player can meet says what is wrong)
def score_entry(board, req):   # a posted score -> its clean fields, or the words saying why it was turned down
    nv, lv, pm = req.get('n'), req.get('lv'), req.get('playMs')
    isint = lambda v: isinstance(v, int) and not isinstance(v, bool)
    if isinstance(nv, float) and abs(nv) < 1e15: nv = round(nv)   # (a number with a fraction, from an older save)
    if not isint(nv) or nv < 0: return 'bad entry'
    if board[:2] == 'rs': board = 'arena'   # (a ranked season's board holds the same points)
    # (2026-12-28, js/abyssseason.js: 'ab3' is the Abyss Tower's board of Season 3. Its first one's look and cards are kept: next season's boss and statue)
    ab = board[:2] == 'ab'
    if ab:
        import calendar
        sn = int(board[2:]); board = 'tower'
        if sn and isinstance(nv, int) and nv * 6 > time.time() - calendar.timegm((2027, sn, 1, 0, 0, 0)) + 60: return 'That is too many floors for the time this season has run'
    if nv > SCORE_MAX[board]: return 'That score is higher than this board can hold'
    if not isint(lv) or not (1 <= lv <= 999): return 'bad entry'
    if not isinstance(pm, (int, float)) or isinstance(pm, bool) or pm != pm or not (0 <= pm <= RANK_DAYS_MAX * RANK_DAY_MS): return 'bad entry'
    if nv * SCORE_MS[board] > pm + 60000: return 'This hero has too little play time for that score'
    if board == 'asc' and nv and lv < 100 and not rank_rg(req): return 'Ascension needs a level 100 or regressed hero'
    if board in SCORE_LOW and nv < RTIME_MIN: return 'Raid clears under %d seconds are not counted' % (RTIME_MIN // 1000)
    E = { 'name': rank_name(req.get('name')), 'cls': rank_name(req.get('cls'), '', 16), 'lv': lv, 'n': nv }
    rg = rank_rg(req)
    if rg: E['rg'] = rg
    if ab: E['k'] = crowd_look(req.get('look'))
    if board in SCORE_CARDS or ab:
        cs = score_cards(req.get('cards'))
        if cs: E['cards'] = cs
        if cs and req.get('cn'): E['cn'] = 1   # (2026-12-26: the cards held when it was shared: the record is older than the saving of cards)
    if board == 'book':
        tot = req.get('tot')
        if not isint(tot) or not (1 <= tot <= SCORE_MAX['book']) or nv > tot: return 'bad entry'
        E['tot'] = tot
    if rank_rude(E['name']): return 'Please share with a kinder hero name'
    if rank_rude(E['cls']): E['cls'] = ''
    return E


def people_add(kind, h):   # one person's hashed id into the never-expiring play or download count (Upstash, or memory on a PC)
    if KV_URL: kv(['PFADD', 'people:' + kind, h])
    else: STATS_MEM.setdefault('people:' + kind, set()).add(h)


def people_count(kind):
    if KV_URL: return int(kv(['PFCOUNT', 'people:' + kind]) or 0)
    return len(STATS_MEM.get('people:' + kind, set()))


PEOPLE_MERGED = [False]


def people_merge_past():   # once: the website game's and the app's past hellos (the last 35 days, all that Upstash still keeps)
    if PEOPLE_MERGED[0]: return
    days = [time.strftime('%Y%m%d', time.gmtime(time.time() - i * 86400)) for i in range(36)]
    if KV_URL:
        if kv(['SET', 'people:merged', time.strftime('%Y%m%d', time.gmtime()), 'NX']) == 'OK':
            kv(['PFMERGE', 'people:play', 'people:play', *['stats:web:' + d for d in days]])
            kv(['PFMERGE', 'people:download', 'people:download', *['stats:app:' + d for d in days]])
    else:
        for kind, plat in (('play', 'web'), ('download', 'app')):
            for d in days: STATS_MEM.setdefault('people:' + kind, set()).update(STATS_MEM.get('stats:%s:%s' % (plat, d), set()))
    PEOPLE_MERGED[0] = True


CLICKS = {}


def click_ok(ip, now):   # 20 clicks in 10 minutes from one address at most, so nobody can pump the counts up
    L = [t for t in CLICKS.get(ip, []) if now - t < 600]
    if len(L) >= 20: CLICKS[ip] = L; return False
    L.append(now); CLICKS[ip] = L
    if len(CLICKS) > 5000: CLICKS.clear()
    return True


# LAG REPORTS (_lag above): 6 reports an hour and 60 look-ups in 10 minutes from one address (memory only), 200 KB each at most
LAG_RATE, LAG_MAX, LAG_DAYS = {}, 200 << 10, 14
LAG_ABC, LAG_CODE_LEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6
LAG_DIR = os.path.join(ROOT, 'saves', 'lagreports')
LAG_KEYS = ('v', 'build', 'live', 'apk', 'at', 'recMs', 'runs', 'app', 'device', 'set', 'sum', 'hitches', 'idle', 'long', 'heap')
# (2026-12-22, lag report ERFDP8: the fields js/lagreport.js added later were dropped here, so no report ever carried them: the
# heat and graphics probes (2026-12-12), the ground painter's steps (bgTune, 2026-11-30), the rift guard's kept error (riftErr,
# 2026-11-30) and the frame errors (frameErr, 2026-12-19). Kept now, each only as the kind of value the game sends.)
LAG_MORE = { 'probes': list, 'probeEvery': (int, float), 'pressureApi': bool, 'batteryApi': bool, 'bgTune': dict, 'riftErr': list, 'frameErr': list,
             'net': dict }   # (net: the connection's own notes, js/netcare.js, 2026-12-23)


def lag_ok(what, ip, now):
    span, most = (3600, 6) if what == 'post' else (600, 60)
    k = (what, ip); L = [t for t in LAG_RATE.get(k, []) if now - t < span]
    if len(L) >= most: LAG_RATE[k] = L; return False
    L.append(now); LAG_RATE[k] = L
    if len(LAG_RATE) > 5000: LAG_RATE.clear()
    return True


def lag_clean(r):   # a sent report -> only the fields the game sends (the hero: level, class and zone, nothing else), or None
    if not isinstance(r, dict) or r.get('v') != 1 or not isinstance(r.get('hitches'), list) or not isinstance(r.get('sum'), dict): return None
    out = { k: r[k] for k in LAG_KEYS if k in r }
    for k, ty in LAG_MORE.items():
        if isinstance(r.get(k), ty): out[k] = r[k]
    h = r.get('hero')
    if isinstance(h, dict): out['hero'] = { 'lv': h.get('lv') if isinstance(h.get('lv'), int) else 0, 'cls': str(h.get('cls') or '')[:24], 'zone': str(h.get('zone') or '')[:60] }
    return out


def lag_file(code):   # this PC's stored report for a code, or None
    import glob
    L = sorted(glob.glob(os.path.join(LAG_DIR, '*_%s.json' % code)))
    return L[-1] if L else None


def market_ip(h):   # A7: the caller's address (the hosted server sits behind a proxy that names it)
    fw = h.headers.get('X-Forwarded-For') if KV_URL else None
    return (fw or h.client_address[0]).split(',')[0].strip()[:64]


def market_rate(what, who, now, span, most):   # A7: at most `most` calls of one kind in `span` seconds from one player or address
    k = (what, who); L = [t for t in MARKET_RATE.get(k, []) if now - t < span]
    if len(L) >= most: MARKET_RATE[k] = L; return False
    L.append(now); MARKET_RATE[k] = L
    if len(MARKET_RATE) > 20000: MARKET_RATE.clear()
    return True


def market_price_cap(kind, it):
    # A7: what a shop asks for one like it (js/market.js: cards 150 x (rank+1)^2, twice for a fusion; js/shop.js gearPrice: gear
    # 30 x (rank+1)^2 plus about twice its stats), times MARKET_PRICE_K; never under MARKET_PRICE_MIN, never over the game's own top
    t = it.get('tier') if isinstance(it.get('tier'), int) else 0
    if kind == 'card': base = 150 * (t + 1) ** 2 * (2 if it.get('fusion') else 1)
    else:
        st = it.get('stats') if isinstance(it.get('stats'), dict) else {}
        base = 30 * (t + 1) ** 2 + 4 * sum(v for v in st.values() if isinstance(v, (int, float)) and not isinstance(v, bool))
    return int(min(9999999, max(MARKET_PRICE_MIN, base * MARKET_PRICE_K)))


def market_seen(M, mid, it, now, add=False):
    # A7: the server keeps no one's bag, so it can't know who owns what. It can tell the SAME item (the seller, its id and its
    # contents) coming twice, which is what a copied or edited save would send. An item that comes back to its owner (taken
    # back, a week old, or bought) gets a fresh id in their game (mktGive), so it can be listed again.
    import hashlib, json
    try: key = hashlib.sha256((mid + '|' + json.dumps(it, sort_keys=True)).encode()).hexdigest()[:20]
    except Exception: return True
    S = M.setdefault('seen', {})
    if add:
        S[key] = now
        if len(S) > MARKET_SEEN_MAX:
            for k in sorted(S, key=S.get)[:len(S) - MARKET_SEEN_MAX]: del S[k]
        return True
    for k in [k for k, t in S.items() if now - t > MARKET_SEEN_DAYS * 86400]: del S[k]
    return key in S


def market_day_gold(M, what, mid, now, add=0):   # A7: gold one hero spent / earned on the market in the last 24 hours
    D = M.setdefault(what, {})
    L = [x for x in D.get(mid, []) if now - x[0] < 86400]
    if add: L.append([now, add])
    if L: D[mid] = L
    else: D.pop(mid, None)
    if add and len(D) > 5000:
        for k in [k for k, v in D.items() if not v or now - v[-1][0] >= 86400]: del D[k]
    return sum(x[1] for x in L)


def market_ip_gold(ip, now, add=0):   # A7: the same from one address (in memory only: addresses are not stored)
    L = [x for x in MARKET_IP_GOLD.get(ip, []) if now - x[0] < 86400]
    if add: L.append((now, add))
    if L: MARKET_IP_GOLD[ip] = L
    else: MARKET_IP_GOLD.pop(ip, None)
    if len(MARKET_IP_GOLD) > 5000: MARKET_IP_GOLD.clear()
    return sum(x[1] for x in L)


def market_post_ok(ip, now):   # a few listings a minute from one address (6), so nobody can flood the board
    L = [t for t in MARKET_POSTS.get(ip, []) if now - t < 60]
    if len(L) >= 6: MARKET_POSTS[ip] = L; return False
    L.append(now); MARKET_POSTS[ip] = L
    if len(MARKET_POSTS) > 5000: MARKET_POSTS.clear()
    return True


# A REPLACED HERO IS KEPT: when an incoming save looks like a different hero (another name) or a much weaker one (2+ levels
# lower: a New Game over the old hero), the copy on disk is archived first as saves/archive/<port><device>/<name>_Lv<lv>_<time>.json
# (the newest 30 are kept), so a hero replaced by mistake can still be brought back (the title's PREVIOUS HEROES: savearchive.js).
# force: always archive (a restore of an archived hero puts the current one away first).
def save_archive(f, a, body, force=False):
    import json, re, time, shutil
    if not os.path.exists(f): return
    try:
        old = json.loads(open(f, 'rb').read()); new = json.loads(body)
        name = lambda p: ((p.get('look') or {}).get('name') or 'hero')
        if not force and name(old) == name(new) and (old.get('lv') or 1) - (new.get('lv') or 1) < 2: return
        os.makedirs(a, exist_ok=True)
        safe = re.sub(r'[^A-Za-z0-9_-]+', '_', name(old))[:24] or 'hero'
        shutil.copyfile(f, os.path.join(a, '%s_Lv%d_%s.json' % (safe, old.get('lv') or 1, time.strftime('%Y%m%d-%H%M%S'))))
        keep = sorted(os.listdir(a), key=lambda x: os.path.getmtime(os.path.join(a, x)))
        for x in keep[:-30]: os.remove(os.path.join(a, x))
    except Exception:
        pass
# THE HOSTED SERVER (2026-11-19, Render's free plan): it keeps no files between restarts, so the market board is kept in a free
# Upstash Redis database instead, when Render passes its address and token (UPSTASH_REDIS_REST_URL / _TOKEN, set in Render's
# dashboard, never in this code). Without them the board is the saves/ file, as before.
KV_URL, KV_TOKEN = os.environ.get('UPSTASH_REDIS_REST_URL', '').rstrip('/'), os.environ.get('UPSTASH_REDIS_REST_TOKEN', '')


def kv(cmd):   # one Redis command over Upstash's REST API, e.g. ['GET', key] -> its value
    import json, urllib.request
    r = urllib.request.Request(KV_URL, data=json.dumps(cmd).encode(), headers={ 'Authorization': 'Bearer ' + KV_TOKEN, 'Content-Type': 'application/json' })
    with urllib.request.urlopen(r, timeout=8) as x: return json.loads(x.read()).get('result')


# SHARED STORES (2026-12-24, before the move to the Ohio server). The market, the rankings, the hunters board and the raid records are
# each one Upstash key holding the whole board. A server used to read it once, keep it in memory and save its own copy over it, so with
# two servers in use at once (any move: games already open and older apps stay with the old one) each wiped out what the other had
# saved. Now a change takes that board's lock in the database, reads the newest board, changes it, and saves it only while it still
# holds the lock, letting go in the same step. A change that can't be saved answers 'try again' and has not happened.
# Reading takes no lock and may be DB_FRESH s old; while the database doesn't answer, the last board seen is shown.
DB_FRESH, DB_WAIT, DB_LEASE = 3, 5, 45   # (seconds: how old a read may be · how long to wait for the lock · a dead server's lock ends)
DB_SEEN = {}   # key -> (when, the board's text)
DB_SAVE = "if redis.call('GET',KEYS[2])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2]) redis.call('SET',KEYS[3],'1','PX',120000) redis.call('DEL',KEYS[2]) return 1 end return redis.call('EXISTS',KEYS[3])"   # (KEYS[3]: a two-minute note that this very save was done, for a repeat after a lost answer)
DB_DROP = "if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0"


class Shared:
    """with Shared() as db: X = db.load(key, write) ... db.save(X). Leaving the block lets the lock go."""
    def __init__(self): self.key = self.tok = None

    def __enter__(self): return self

    def __exit__(self, *e): self.drop()

    def load(self, key, write=False):   # -> the board, or None when there is none yet; raises when it can't be had
        import json
        self.key, now = key, time.time(); seen = DB_SEEN.get(key)
        if not write:
            if seen and now - seen[0] < DB_FRESH: v = seen[1]
            else:
                try: v = kv(['GET', key])
                except Exception:
                    if not seen: raise
                    v = seen[1]
                else: DB_SEEN[key] = (now, v)
            return json.loads(v) if v else None
        self.tok = os.urandom(8).hex(); end = now + DB_WAIT
        try:
            while kv(['SET', 'lock:' + key, self.tok, 'NX', 'PX', str(DB_LEASE * 1000)]) != 'OK':
                if time.time() > end: raise TimeoutError('the board is in use')
                time.sleep(0.05 + os.urandom(1)[0] / 2550)
            v = kv(['GET', key])
        except Exception: self.drop(); raise
        return json.loads(v) if v else None

    def save(self, obj):   # True once it is stored. Asked up to three times: a save whose answer got lost counts as stored
        import json
        if not self.tok: return True   # (a read only: nothing to keep, the next change does the tidying again)
        s = json.dumps(obj)
        for n in range(3):
            try: ok = kv(['EVAL', DB_SAVE, '3', self.key, 'lock:' + self.key, 'saved:' + self.tok, self.tok, s])
            except Exception as e: print(self.key, 'not saved to the database:', e, flush=True); time.sleep(0.2 * n); continue
            if ok == 1: self.tok = None; DB_SEEN[self.key] = (time.time(), s); return True
            print(self.key, 'not saved: the lock ran out', flush=True); return False
        return False

    def drop(self):
        if not self.tok: return
        tok, self.tok = self.tok, None
        try: kv(['EVAL', DB_DROP, '1', 'lock:' + self.key, tok])
        except Exception: pass   # (it ends by itself, DB_LEASE)


# EVERY RANKING BOARD CLEARED ONCE (2026-12-30, the user: "better idea just delete everyone in the board and start over", then "Clear all
# boards"): the first hosted server that starts with this empties the three stores under their locks. Each is copied to bak:<BOARD_RESET>:<key>
# first and read back; no good copy, no wipe. The note reset:<BOARD_RESET>:<key> keeps it from ever happening again. A PC's own boards are untouched.
BOARD_RESET, BOARD_KEYS = '20261230', ('zch_rank', 'zch_score', 'zch_invboard')


def board_reset():   # -> True once all three are done
    import json
    done = 0
    for key in BOARD_KEYS:
        note, bak = 'reset:%s:%s' % (BOARD_RESET, key), 'bak:%s:%s' % (BOARD_RESET, key)
        try:
            if kv(['GET', note]): done += 1; continue
            with Shared() as db:
                X = db.load(key, True)
                if kv(['GET', note]): done += 1; continue   # (another server did it while this one waited for the lock)
                if X:
                    kv(['SET', bak, json.dumps(X), 'NX']); B = kv(['GET', bak])
                    if not B or json.loads(B) != X: print(key, 'not cleared: its copy is not the same', flush=True); continue
                    if not db.save({}): continue
                kv(['SET', note, str(int(time.time()))]); done += 1; print(key, 'cleared, copy in', bak, flush=True)
        except Exception as e: print(key, 'not cleared yet:', e, flush=True)
    return done == len(BOARD_KEYS)


def board_reset_run():
    for n in range(10):
        if board_reset(): return
        time.sleep(20)


# FIRST STEPS (2026-11-28): the funnel's steps in order (js/funnel.js ZFUN_STEPS has the same keys), how long its counts are
# kept, the most builds tracked at once, and the per-address limit (a new hero sends 7 steps at most, a few heroes per family)
FUNNEL_STEPS = [('start', 'started (hero created)'), ('world', 'entered the world'), ('fight', 'won a first fight'), ('card', 'got a first card'),
                ('min1', 'played 1 minute'), ('b_spell', 'beach: used a card'), ('b_big', 'beach: beat the Giant Slime'), ('b_town', 'beach: left for town'), ('min3', 'played 3 minutes'),
                ('homein', 'finished the first quest at home'), ('sum1', 'made a first summon'), ('min5', 'played 5 minutes'), ('min10', 'played 10 minutes'), ('min20', 'played 20 minutes'), ('min30', 'played 30 minutes'),
                ('day2', 'came back another day'), ('day7', 'came back after 7 days'),
                # (2026-12-26, js/stay.js: where a visit in the first half hour ended, and the one question on exit)
                ('q_beach', 'closed the game: on the beach'), ('q_town', 'closed the game: in a town'), ('q_house', 'closed the game: in a house'), ('q_wild', 'closed the game: in the Wilds'), ('q_menu', 'closed the game: in a menu'), ('q_hub', 'closed the game: on the hub'), ('q_down', 'closed the game: after falling'),
                ('why_bed', 'stopped: bedtime'), ('why_busy', 'stopped: something came up'), ('why_lost', 'stopped: lost or confused'), ('why_hard', 'stopped: too hard'), ('why_slow', 'stopped: ran slowly'), ('why_bore', 'stopped: boring')]
FUNNEL_KEYS = { k for k, _ in FUNNEL_STEPS }
FUNNEL_DAYS, FUNNEL_BUILDS_MAX, FUNNEL_RATE = 30, 40, (600, 150)
FUNNEL_FILE = os.path.join(ROOT, 'saves', 'funnel_stats.json')
FUNNEL_LOCK, FUNNEL_IPS, FUNNEL_MEM = threading.Lock(), {}, [None]


def funnel_day(back=0, now=None):
    return time.strftime('%Y%m%d', time.gmtime((time.time() if now is None else now) - back * 86400))


def funnel_hash(h):
    import hashlib
    return hashlib.sha256(('zenonia-funnel:' + h).encode()).hexdigest()[:24]


def funnel_ok(ip, now):   # at most 60 steps in 10 minutes from one address (memory only), so nobody can pump the counts up
    span, most = FUNNEL_RATE
    with FUNNEL_LOCK:
        L = [t for t in FUNNEL_IPS.get(ip, []) if now - t < span]
        if len(L) >= most: FUNNEL_IPS[ip] = L; return False
        L.append(now); FUNNEL_IPS[ip] = L
        if len(FUNNEL_IPS) > 5000: FUNNEL_IPS.clear()
        return True


def funnel_file_load(now=None):   # (a PC without Upstash) {'d': {day: {step: [hash]}}, 'b': {build: {step: {hash: day}}}}, pruned to 30 days
    import json
    M = FUNNEL_MEM[0]
    if M is None:
        try: M = json.loads(open(FUNNEL_FILE, 'rb').read())
        except Exception: M = {}
        if not isinstance(M, dict): M = {}
        M.setdefault('d', {}); M.setdefault('b', {}); FUNNEL_MEM[0] = M
    keep = { funnel_day(i) for i in range(FUNNEL_DAYS) }   # (pruned by the real clock, whatever day a caller asks about)
    for d in [d for d in M['d'] if d not in keep]: M['d'].pop(d, None)
    for b, v in list(M['b'].items()):
        if not isinstance(v, dict): M['b'].pop(b, None); continue
        for k in list(v): v[k] = { h: d for h, d in v[k].items() if d in keep } if isinstance(v[k], dict) else {}
        for k in [k for k in v if not v[k]]: v.pop(k)
        if not v: M['b'].pop(b, None)
    return M


def funnel_file_save(M):
    import json
    os.makedirs(os.path.dirname(FUNNEL_FILE), exist_ok=True); tmp = FUNNEL_FILE + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as o: json.dump(M, o)
    os.replace(tmp, FUNNEL_FILE)


def funnel_add(step, hero, build, now=None):   # one hero reached one step: its hashed id into today's counter (and its build's)
    if step not in FUNNEL_KEYS: return False
    h, day, ex = funnel_hash(hero), funnel_day(0, now), str(FUNNEL_DAYS * 86400)
    if KV_URL:
        k = 'funnel:%s:%s' % (step, day); kv(['PFADD', k, h]); kv(['EXPIRE', k, ex])
        if kv(['SISMEMBER', 'funnel:builds', build]) or int(kv(['SCARD', 'funnel:builds']) or 0) < FUNNEL_BUILDS_MAX:
            kv(['SADD', 'funnel:builds', build]); kv(['EXPIRE', 'funnel:builds', ex])
            kb = 'funnelb:%s:%s' % (build, step); kv(['PFADD', kb, h]); kv(['EXPIRE', kb, ex])
        return True
    with FUNNEL_LOCK:
        M = funnel_file_load(now)
        S = M['d'].setdefault(day, {}).setdefault(step, [])
        if h not in S: S.append(h)
        if build in M['b'] or len(M['b']) < FUNNEL_BUILDS_MAX:
            M['b'].setdefault(build, {}).setdefault(step, {})[h] = day
        try: funnel_file_save(M)
        except Exception: pass
    return True


def funnel_counts(days, now=None):   # step -> different heroes that reached it in the last `days` UTC days (today included)
    ds = [funnel_day(i, now) for i in range(min(days, FUNNEL_DAYS))]
    if KV_URL: return { k: int(kv(['PFCOUNT', *['funnel:%s:%s' % (k, d) for d in ds]]) or 0) for k, _ in FUNNEL_STEPS }
    with FUNNEL_LOCK:
        M = funnel_file_load(now)
        return { k: len(set().union(*[set((M['d'].get(d) or {}).get(k) or []) for d in ds])) for k, _ in FUNNEL_STEPS }


def funnel_builds(now=None):   # build -> {step: heroes} for the builds seen in the last 30 days, newest build first
    if KV_URL:
        bs = sorted(kv(['SMEMBERS', 'funnel:builds']) or [], reverse=True)
        return [(b, { k: int(kv(['PFCOUNT', 'funnelb:%s:%s' % (b, k)]) or 0) for k, _ in FUNNEL_STEPS }) for b in bs]
    with FUNNEL_LOCK:
        M = funnel_file_load(now)
        return [(b, { k: len(M['b'][b].get(k) or []) for k, _ in FUNNEL_STEPS }) for b in sorted(M['b'], reverse=True)]


def funnel_rows(C):   # [(step, label, heroes, percent of started)]
    base = C.get('start') or 0
    return [(k, lbl, C.get(k) or 0, round(100.0 * (C.get(k) or 0) / base, 1) if base else 0.0) for k, lbl in FUNNEL_STEPS]


def funnel_lines(days, now=None):
    return ['%-24s %6d  %5.1f%%' % (lbl, n, p) for _, lbl, n, p in funnel_rows(funnel_counts(days, now))]


def funnel_html(now=None):
    import html as H
    def table(title, C):
        r = ''.join('<tr><td>%s</td><td>%d</td><td>%.1f%%</td></tr>' % (H.escape(lbl), n, p) for _, lbl, n, p in funnel_rows(C))
        return '<h2>%s</h2><table><tr><th>step</th><th>heroes</th><th>of started</th></tr>%s</table>' % (H.escape(title), r)
    parts = [table('Last 7 days', funnel_counts(7, now)), table('Last 30 days', funnel_counts(30, now))]
    for b, C in funnel_builds(now)[:12]: parts.append(table('Build ' + b + ' (its heroes, last 30 days)', C))
    css = 'body{font:14px/1.4 sans-serif;background:#1d1a24;color:#eee8d8;margin:16px}table{border-collapse:collapse;margin-bottom:8px}td,th{padding:3px 10px;border-bottom:1px solid #4a4458;text-align:right}td:first-child,th:first-child{text-align:left}h2{font-size:15px;color:#ffd27a}'
    note = '<p>Different new heroes that reached each step (UTC days; a hero counts in a window if it reached the step in it). Percent is of &quot;started&quot; in the same window. Counts are close estimates (within about 1%).</p>'
    return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>First steps</title><style>%s</style><h1>First steps</h1>%s%s' % (css, note, ''.join(parts))


ROOMS_MAX, SHARES_MAX = 300, 2000   # (public server: open rooms and waiting hero codes at once)
NET_GUESTS = 3   # (four players in a room: the host and three friends)
NET_BOOT = '%x' % (int.from_bytes(os.urandom(6), 'big'))   # (this start of the server, /net/boot)
RAID_GIVE = 2.5   # (/net/raidgive)
RAID_LOAD = 30   # (seconds a hunter who took a raid room over has to start their game: /net/raidtake)


# THE HOST'S KEY (2026-12-23, online stability item 5): see hk in _net. Games on online version 3 or later get one.
def host_key(body): return os.urandom(8).hex() if net_proto(body)[0] >= 3 else None
def gen_id(): return os.urandom(4).hex()
def host_key_ok(R, hk): return (R.get('hk') or '') == (hk or '')


def given(R, now): return bool(R.get('give')) and now - R['give'] >= RAID_GIVE


def host_quiet(R, now):   # seconds since the host was last heard from; one still starting their game after a take-over counts as there
    q = now - R.get('hseen', R['seen'])
    return max(0, q - (RAID_LOAD - 6)) if R.get('loading') else q


# THE FASTEST RAID CLEARS (/net/raidrec). (2026-12-23, online stability item 44: they were kept and saved inside NET_LOCK, so every
# room stood still while the storage answered, up to 8 s, just as a raid was cleared. They have their own lock now, and the saving
# is done by a thread of its own, the newest state only.)
RAIDREC_LOCK, RAIDREC_SAVE = threading.Lock(), { 'busy': False, 'again': False }


def raid_records(body, port):   # body: a clear to add (POST), or None -> what /net/raidrec answers
    import json
    global RAIDREC
    f = os.path.join(ROOT, 'saves', 'raid_record_x%d_%d.json' % (RAID_X, port)); wk = int(time.time() // 604800)
    with RAIDREC_LOCK:
        if RAIDREC is None:
            RAIDREC = {}
            try:
                if not KV_URL and os.path.exists(f): RAIDREC = json.load(open(f, encoding='utf-8'))
            except Exception: RAIDREC = {}
        # (2026-12-24: read again now and then, as another server may have a faster clear: SHARED STORES)
        if KV_URL and time.time() - RAIDREC_SAVE.get('read', 0) > 30:
            try: raid_records_join(RAIDREC, Shared().load(RAID_KEY)); RAIDREC_SAVE['read'] = time.time()
            except Exception: pass
        if RAIDREC.get('week') != wk: RAIDREC['week'] = wk; RAIDREC['wbest'] = None
        if body is not None:
            try: E = json.loads(body or b'{}'); ms = int(E.get('ms') or 0); names = [str(x)[:24] for x in (E.get('names') or [])][:4]
            except (ValueError, TypeError, AttributeError): return { 'error': 'bad record' }
            if not (RTIME_MIN <= ms <= 3600000) or not names: return { 'error': 'bad record' }
            rec = { 'ms': ms, 'names': names, 'at': int(time.time()) }; changed = False
            for key in (('wbest', 'best') if E.get('x') == RAID_X else ()):
                if not RAIDREC.get(key) or ms < RAIDREC[key]['ms']: RAIDREC[key] = rec; changed = True
            if changed:
                if RAIDREC_SAVE['busy']: RAIDREC_SAVE['again'] = True
                else: RAIDREC_SAVE['busy'] = True; threading.Thread(target=raid_records_save, args=(f,)).start()
        return { 'week': wk, 'wbest': RAIDREC.get('wbest'), 'best': RAIDREC.get('best'), 'x': RAID_X }


def raid_records_join(A, B):   # the faster clears of the two, into A (a week's best only from the newer week)
    B = B or {}; wa, wb = A.get('week') or 0, B.get('week') or 0
    fast = lambda *L: min([r for r in L if r], key=lambda r: r['ms'], default=None)
    A['wbest'] = fast(A.get('wbest') if wa >= wb else None, B.get('wbest') if wb >= wa else None)
    A['best'] = fast(A.get('best'), B.get('best')); A['week'] = max(wa, wb)
    return A


def raid_records_save(f):
    import json
    while True:
        with RAIDREC_LOCK: RAIDREC_SAVE['again'] = False; s = json.dumps(RAIDREC)
        try:
            if KV_URL:
                with Shared() as db:
                    if not db.save(raid_records_join(json.loads(s), db.load(RAID_KEY, True))): raise OSError('the database did not take it')
            else:
                os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
                with open(tmp, 'w', encoding='utf-8') as o: o.write(s)
                os.replace(tmp, f)
        except Exception as e: print('raid record not saved:', e, flush=True)
        with RAIDREC_LOCK:
            if not RAIDREC_SAVE['again']: RAIDREC_SAVE['busy'] = False; return


# A RECORD OF THE CONNECTION FROM EVERY RAID (2026-12-23, online stability item 108; js/netlight.js, shown by tools/net_record.py).
# Numbers only: no name, room, hero or address is kept with them. The last RAIDSTAT_MAX, saved at most once a minute by a thread of its own.
RAIDSTAT_MAX, RAIDSTAT_KEY, RAIDSTAT_LOCK = 600, 'zch_raidstat', threading.Lock()
RAIDSTAT = { 'rows': None, 'saving': False, 'new': [] }   # (new: rows not stored yet, on the hosted server)
RAIDSTAT_TOP = { 'h': 1, 'n': 4, 's': 7200, 'rt': 9999, 'rw': 60000, 'g': 60000, 'gw': 600000, 'gl': 9999, 'sk': 99999, 'dr': 999, 'tk': 99, 'fps': 240, 'sl': 100, 'kb': 9999, 'lv': 2, 'ph': 1, 'ws': 1, 'sm': 1, 'w': 1 }


def raid_stats(body, port, ip):   # body: one game's numbers (POST), or None -> the last ones
    import json, re
    f = os.path.join(ROOT, 'saves', 'raid_stats_%d.json' % port)
    with RAIDSTAT_LOCK:
        if RAIDSTAT['rows'] is None:
            RAIDSTAT['rows'] = []
            try:
                if not KV_URL and os.path.exists(f): RAIDSTAT['rows'] = json.load(open(f, encoding='utf-8'))
            except Exception: pass
        L = RAIDSTAT['rows']
        if body is None:
            if KV_URL:
                try: L = Shared().load(RAIDSTAT_KEY) or []
                except Exception: L = []
                L = (L + RAIDSTAT['new'])[-RAIDSTAT_MAX:]
            return { 'rows': L }
        now = time.time()
        if not market_rate('raidstat', ip, now, 3600, 60): return { 'ok': True }
        try: E = json.loads(body or b'{}')
        except ValueError: return { 'error': 'bad numbers' }
        if not isinstance(E, dict) or E.get('v') != 1: return { 'error': 'bad numbers' }
        r = { 'at': int(now // 3600 * 3600), 'b': re.sub(r'[^0-9A-Za-z.-]', '', str(E.get('b') or ''))[:24] }
        for k, top in RAIDSTAT_TOP.items():
            v = E.get(k); r[k] = max(0, min(top, v)) if isinstance(v, (int, float)) and not isinstance(v, bool) and v == v else 0
        if KV_URL: L = RAIDSTAT['new']
        L.append(r); del L[:-RAIDSTAT_MAX]
        if not RAIDSTAT['saving']: RAIDSTAT['saving'] = True; threading.Thread(target=raid_stats_save, args=(f,), daemon=True).start()
    return { 'ok': True }


def raid_stats_save(f):
    import json
    time.sleep(60 if KV_URL else 2)
    with RAIDSTAT_LOCK: RAIDSTAT['saving'] = False; s = json.dumps(RAIDSTAT['rows'], separators=(',', ':')); new = RAIDSTAT['new']; RAIDSTAT['new'] = []
    try:
        if KV_URL:
            try:
                with Shared() as db:
                    if not db.save(((db.load(RAIDSTAT_KEY, True) or []) + new)[-RAIDSTAT_MAX:]): raise OSError('the database did not take it')
            except Exception:   # (kept for the next save)
                with RAIDSTAT_LOCK: RAIDSTAT['new'] = (new + RAIDSTAT['new'])[-RAIDSTAT_MAX:]
                raise
        else:
            os.makedirs(os.path.dirname(f), exist_ok=True); tmp = f + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as o: o.write(s)
            os.replace(tmp, f)
    except Exception as e: print('raid numbers not saved:', e, flush=True)


# GAME VERSIONS (2026-12-13, js/netlink.js NET_PROTO): each game says which online version it speaks (v) and the oldest it can
# still play with (min). Games from before this say nothing: version 1.
def net_proto(body):
    try:
        import json
        p = json.loads(body or b'{}').get('proto') or {}
        return (int(p.get('v') or 1), int(p.get('min') or 1))
    except (ValueError, AttributeError, TypeError):
        return (1, 1)


def net_proto_q(q):
    try: return (int((q.get('pv') or ['1'])[0]), int((q.get('pmin') or ['1'])[0]))
    except ValueError: return (1, 1)


def net_fits(a, b):   # two games can play together when each is at least the other's oldest
    return a[0] >= b[1] and b[0] >= a[1]

# THE OPEN LINE's plumbing (NoCache._ws, 2026-12-12)
import collections, socket, struct, zlib
WS_SQUEEZE, WS_LEVEL = 200, 5   # (messages this big or bigger are squeezed, at this zlib level: quick, most of the gain)
WS_AHEAD = 12   # (snapshots on their way to a friend at most, about 0.7 s of play: _ws, p=1)
WS_IDLE = 120   # (seconds a line may stay silent before it is closed; the game sends a keep-alive every 20 s)


class WsConn:
    """One open line. send() never waits on the network: a writer thread of its own does the sending."""
    def __init__(self, sock, deflate=False):
        self.sock, self.open, self.q, self.latest, self.deflate, self.z = sock, True, collections.deque(), None, deflate, False
        self.sent, self.got = 0, None   # (snapshots sent, and how many the friend says they have: None until they say so)
        self.cv = threading.Condition()
        threading.Thread(target=self._write, daemon=True).start()

    def send(self, data, latest=False, op=1, keep=None):
        with self.cv:
            if not self.open: return
            if latest:
                # (a slow reader gets the newest snapshot only; one carrying the profiles is never dropped: the game sends those
                # only when they change, js/netlink.js. keep: said by the caller, for a squeezed one)
                if self.latest is not None and self.latest[2]: self.q.append(self.latest[:2] + (True,))
                self.latest = (op, data, (b'"host":{' in data) if keep is None else keep)
            else:
                if len(self.q) >= 200: self.q.popleft()
                self.q.append((op, data, False))
            self.cv.notify()

    def ack(self, n):   # (the friend has n snapshots)
        with self.cv: self.got = min(n, self.sent); self.cv.notify()

    def _full(self): return self.got is not None and self.sent - self.got >= WS_AHEAD

    def close(self):
        with self.cv:
            if not self.open: return
            self.open = False; self.cv.notify()
        try: self.sock.shutdown(socket.SHUT_RDWR)
        except OSError: pass

    def _write(self):
        while True:
            with self.cv:
                while self.open and not self.q and (self.latest is None or self._full()): self.cv.wait()
                if not self.open: return
                items = list(self.q); self.q.clear()
                if self.latest is not None and not self._full(): items.append(self.latest[:2] + (True,)); self.latest = None
                self.sent += sum(1 for x in items if x[2])
            try:
                for op, d, _ in items: self.sock.sendall(ws_frame(d, op, self.deflate and op == 1 and len(d) >= WS_SQUEEZE))
            except OSError:
                self.close(); return


def ws_frame(d, op=1, squeeze=False):
    b0 = 0x80 | op
    if squeeze:
        co = zlib.compressobj(WS_LEVEL, zlib.DEFLATED, -15)
        z = co.compress(d) + co.flush(zlib.Z_SYNC_FLUSH)
        d = z[:-4] if z.endswith(b'\x00\x00\xff\xff') else z
        b0 |= 0x40
    n = len(d)
    if n < 126: return struct.pack('!BB', b0, n) + d
    if n < 65536: return struct.pack('!BBH', b0, 126, n) + d
    return struct.pack('!BBQ', b0, 127, n) + d


def ws_read(f, most, c):
    """The next whole message from a line as (opcode, bytes), answering pings on the way; (None, None) once it closed."""
    def rd(k):
        b = f.read(k) if k else b''
        if len(b) < k: raise EOFError
        return b
    parts, first, size, squeezed = [], None, 0, False
    try:
        while True:
            h = rd(2)
            fin, op, n = h[0] & 0x80, h[0] & 0x0f, h[1] & 0x7f
            if n == 126: n = struct.unpack('!H', rd(2))[0]
            elif n == 127: n = struct.unpack('!Q', rd(8))[0]
            if n > most or size + n > most: return None, None
            mask = rd(4) if h[1] & 0x80 else b''
            d = rd(n)
            # (the browser masks what it sends: undone with one big number, fast even for a 20 KB snapshot)
            if mask and n: d = (int.from_bytes(d, 'big') ^ int.from_bytes((mask * (n // 4 + 1))[:n], 'big')).to_bytes(n, 'big')
            if op == 8: return None, None
            if op == 9: c.send(d, op=10); continue
            if op == 10: continue
            if op != 0: first, parts, size, squeezed = op, [], 0, bool(h[0] & 0x40)
            parts.append(d); size += n
            if fin:
                d = b''.join(parts)
                if squeezed:
                    if not c.deflate: return None, None
                    dz = zlib.decompressobj(-15); d = dz.decompress(d + b'\x00\x00\xff\xff', most)
                    if dz.unconsumed_tail: return None, None
                return first, d
    except EOFError:
        return None, None


def ws_close_room(R):   # a room closed: its lines too
    if not R: return
    if R.get('ws'): R['ws'].close()
    for g in R['guests'].values():
        if g.get('ws'): g['ws'].close()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 256   # the game asks for ~300 images at once; the default backlog (5) dropped most of them
    daemon_threads = True


# (2026-11-28: run only as a program, so tools/test can import this file and call the handlers without a server)
if __name__ == '__main__':
    if not PUBLIC:   # (the public server gets a finished build; it has no art sources)
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
        import build_pack
        if build_pack.stale(): build_pack.build()   # art changed since the pack was made

    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    port = int(args[0]) if args else int(os.environ.get('PORT') or 8766)   # (Render says which port in $PORT)
    host = '0.0.0.0' if '--lan' in sys.argv else '127.0.0.1'   # --lan: let other computers on your home network join online co-op
    # STAYING AWAKE (2026-12-13, online stability): Render's free plan puts the server to sleep after 15 minutes with no visitors,
    # and the first player then waited ~18 s (invasions and rooms timed out). GitHub's scheduled ping (keepawake.yml) asks every 10
    # minutes but GitHub runs it only every 1-2 hours, so the server now visits its own address every 10 minutes. Render gives the
    # address (RENDER_EXTERNAL_URL); one server awake all month is 744 of the free plan's 750 hours.
    if PUBLIC and KV_URL: threading.Thread(target=board_reset_run, daemon=True).start()
    self_url = os.environ.get('RENDER_EXTERNAL_URL', '').rstrip('/')
    if PUBLIC and self_url:
        import json, threading, time, urllib.request
        # (2026-12-23, moving to a nearer region: the 750 free hours are for all servers together, so only the one the website names in
        # its server.json (tools/deploy_github.py) keeps itself awake; after a move the old one falls asleep by itself. No answer or
        # no such file: awake, as before)
        site = os.environ.get('ZCH_SITE', 'https://justforzenonia.github.io/ZenoniaCardHunter/').rstrip('/')
        def chosen():
            try:
                with urllib.request.urlopen('%s/server.json?t=%d' % (site, time.time()), timeout=30) as r: v = json.loads(r.read()).get('server')
                return not v or v.rstrip('/') == self_url
            except Exception: return True
        def stay_awake():
            while True:
                time.sleep(600)
                if not chosen(): continue
                try: urllib.request.urlopen(self_url + '/health', timeout=60).read()
                except Exception: pass
        threading.Thread(target=stay_awake, daemon=True).start()
    Server((host, port), functools.partial(NoCache, directory=os.path.join(ROOT, 'www') if PUBLIC else ROOT)).serve_forever()
