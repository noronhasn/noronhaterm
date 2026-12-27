'use strict';
// Guia de comandos equivalentes entre fabricantes. Cada linha: categoria, tarefa e o comando em cada sistema.
// "" = não existe / não se aplica. <entre-sinais> = valor que você troca antes de usar.
(function (root) {
  const V = [
    { id: 'cisco', name: 'Cisco IOS' },
    { id: 'juniper', name: 'Juniper Junos' },
    { id: 'huawei', name: 'Huawei VRP' },
    { id: 'datacom', name: 'Datacom DmOS' },
    { id: 'mikrotik', name: 'MikroTik RouterOS' },
    { id: 'extreme', name: 'Extreme EXOS' },
  ];
  const rows = [];
  const r = (cat, task, cisco, juniper, huawei, datacom, mikrotik, extreme) => rows.push({ cat, task, cisco, juniper, huawei, datacom, mikrotik, extreme });

  r('Básico', 'Ver a configuração atual', 'show running-config', 'show configuration', 'display current-configuration', 'show running-config', '/export compact');
  r('Básico', 'Salvar a configuração', 'write memory', 'commit', 'save', 'commit', '(salva sozinho)');
  r('Básico', 'Entrar no modo de configuração', 'configure terminal', 'configure', 'system-view', 'configure', '(sem modo: digite direto)');
  r('Básico', 'Sair do modo de configuração', 'end', 'exit configuration-mode', 'return', 'end', '/');
  r('Básico', 'Versão e modelo do equipamento', 'show version', 'show version', 'display version', 'show system', '/system resource print');
  r('Básico', 'Quem está logado agora', 'show users', 'show system users', 'display users', 'show users', '/user active print');
  r('Básico', 'Reiniciar o equipamento', 'reload', 'request system reboot', 'reboot', 'reload', '/system reboot');

  r('Interfaces', 'Resumo das interfaces (estado e IP)', 'show ip interface brief', 'show interfaces terse', 'display ip interface brief', 'show interface status', '/interface print');
  r('Interfaces', 'Descrição das interfaces', 'show interfaces description', 'show interfaces descriptions', 'display interface description', 'show interface description', '/interface print detail');
  r('Interfaces', 'Detalhe de uma interface', 'show interfaces <if>', 'show interfaces <if> extensive', 'display interface <if>', 'show interface <if>', '/interface print detail where name=<if>');
  r('Interfaces', 'Colocar descrição na interface', 'interface <if>\ndescription <texto>', 'set interfaces <if> description "<texto>"', 'interface <if>\ndescription <texto>', 'interface <if>\ndescription <texto>', '/interface set <if> comment="<texto>"');
  r('Interfaces', 'Desligar uma interface', 'interface <if>\nshutdown', 'set interfaces <if> disable', 'interface <if>\nshutdown', 'interface <if>\nshutdown', '/interface disable <if>');
  r('Interfaces', 'Ligar uma interface', 'interface <if>\nno shutdown', 'delete interfaces <if> disable', 'interface <if>\nundo shutdown', 'interface <if>\nno shutdown', '/interface enable <if>');
  r('Interfaces', 'Configurar endereço IP', 'interface <if>\nip address <ip> <mascara>', 'set interfaces <if> unit 0 family inet address <ip>/<prefixo>', 'interface <if>\nip address <ip> <mascara>', 'interface l3 <nome> lower-layer-if vlan <id>\ninterface l3 <nome> ipv4 address <ip>/<prefixo>', '/ip address add address=<ip>/<prefixo> interface=<if>');
  r('Interfaces', 'Tráfego em tempo real', 'show interfaces <if> | include rate', 'monitor interface <if>', 'display interface <if> | include rate', 'show interface <if>', '/interface monitor-traffic <if>');
  r('Interfaces', 'Sinal óptico do SFP (DDM)', 'show interfaces transceiver detail', 'show interfaces diagnostics optics <if>', 'display transceiver interface <if> verbose', 'show interface <if> transceiver', '/interface ethernet monitor <if>');

  r('VLAN', 'Ver as VLANs', 'show vlan brief', 'show vlans', 'display vlan', 'show vlan', '/interface bridge vlan print');
  r('VLAN', 'Criar uma VLAN', 'vlan <id>\nname <nome>', 'set vlans <nome> vlan-id <id>', 'vlan <id>\ndescription <nome>', 'dot1q vlan <id> name <nome>', '/interface bridge vlan add bridge=<bridge> vlan-ids=<id> tagged=<if>');
  r('VLAN', 'Porta de acesso (sem tag)', 'interface <if>\nswitchport mode access\nswitchport access vlan <id>', 'set interfaces <if> unit 0 family ethernet-switching vlan members <id>', 'interface <if>\nport link-type access\nport default vlan <id>', 'dot1q vlan <id> interface <if> untagged\nswitchport interface <if> native-vlan vlan-id <id>', '/interface bridge port add bridge=<bridge> interface=<if> pvid=<id>');
  r('VLAN', 'Porta tronco (com tag)', 'interface <if>\nswitchport mode trunk\nswitchport trunk allowed vlan <ids>', 'set interfaces <if> unit 0 family ethernet-switching interface-mode trunk vlan members [ <ids> ]', 'interface <if>\nport link-type trunk\nport trunk allow-pass vlan <ids>', 'dot1q vlan <id> interface <if> tagged', '/interface bridge vlan add bridge=<bridge> vlan-ids=<ids> tagged=<if>');
  r('VLAN', 'Tabela de MACs', 'show mac address-table', 'show ethernet-switching table', 'display mac-address', 'show mac-address-table', '/interface bridge host print');

  r('Roteamento', 'Tabela de rotas', 'show ip route', 'show route', 'display ip routing-table', 'show ip route', '/ip route print');
  r('Roteamento', 'Rota estática', 'ip route <rede> <mascara> <gateway>', 'set routing-options static route <rede>/<prefixo> next-hop <gateway>', 'ip route-static <rede> <mascara> <gateway>', 'ip route <rede>/<prefixo> <gateway>', '/ip route add dst-address=<rede>/<prefixo> gateway=<gateway>');
  r('Roteamento', 'Vizinhos OSPF', 'show ip ospf neighbor', 'show ospf neighbor', 'display ospf peer', 'show ip ospf neighbor', '/routing ospf neighbor print');
  r('Roteamento', 'Sessões BGP', 'show ip bgp summary', 'show bgp summary', 'display bgp peer', 'show ip bgp summary', '/routing bgp session print');
  r('Roteamento', 'Tabela ARP', 'show ip arp', 'show arp', 'display arp', 'show arp', '/ip arp print');

  r('Diagnóstico', 'Ping', 'ping <ip>', 'ping <ip> count 5', 'ping <ip>', 'ping <ip>', '/ping <ip> count=5');
  r('Diagnóstico', 'Traceroute', 'traceroute <ip>', 'traceroute <ip>', 'tracert <ip>', 'traceroute <ip>', '/tool traceroute <ip>');
  r('Diagnóstico', 'Vizinhos LLDP', 'show lldp neighbors', 'show lldp neighbors', 'display lldp neighbor brief', 'show lldp neighbors', '/ip neighbor print');
  r('Diagnóstico', 'Vizinhos CDP (só Cisco)', 'show cdp neighbors', '', '', '', '');

  r('Sistema e logs', 'Ver os logs', 'show logging', 'show log messages | last 50', 'display logbuffer', 'show log', '/log print');
  r('Sistema e logs', 'Uso de CPU', 'show processes cpu sorted', 'show chassis routing-engine', 'display cpu-usage', 'show cpu', '/system resource print');
  r('Sistema e logs', 'Uso de memória', 'show memory statistics', 'show chassis routing-engine', 'display memory-usage', 'show memory', '/system resource print');
  r('Sistema e logs', 'Temperatura e energia', 'show environment all', 'show chassis environment', 'display environment', 'show environment', '/system health print');
  r('Sistema e logs', 'Tempo ligado (uptime)', 'show version | include uptime', 'show system uptime', 'display version | include uptime', 'show uptime', '/system resource print');
  r('Sistema e logs', 'Relógio e NTP', 'show ntp status', 'show ntp associations', 'display ntp-service status', 'show ntp status', '/system ntp client print');

  r('Backup e acesso', 'Backup da configuração (TFTP/arquivo)', 'copy running-config tftp://<ip>/<arquivo>', 'save <arquivo>', 'tftp <ip> put vrpcfg.zip', 'copy running-config tftp://<ip>/<arquivo>', '/export file=<arquivo>');
  r('Backup e acesso', 'Aplicar mudança com volta automática', 'reload in 10\n(cancela com: reload cancel)', 'commit confirmed 5', 'commit trial 300\n(VRP8; confirma com: commit)', 'commit confirmed 5\n(confirma com: commit)', '(Modo seguro: Ctrl+X)');
  r('Backup e acesso', 'Criar usuário administrador', 'username <user> privilege 15 secret <senha>', 'set system login user <user> class super-user authentication plain-text-password', 'aaa\nlocal-user <user> password irreversible-cipher <senha>\nlocal-user <user> privilege level 15\nlocal-user <user> service-type ssh', 'aaa user <user> password <senha>\ngroup admin', '/user add name=<user> password=<senha> group=full');
  r('Backup e acesso', 'Ligar o SSH', 'crypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 4\ntransport input ssh\nlogin local', 'set system services ssh', 'stelnet server enable\nrsa local-key-pair create', 'ssh server enable', '/ip service enable ssh');

  // BGP: diagnóstico passo a passo (Juniper em detalhe; os outros quando há comando equivalente)
  const B = 'BGP (troubleshooting)';
  r(B, '1. Resumo das sessões (estado e prefixos)', 'show ip bgp summary', 'show bgp summary', 'display bgp peer', 'show ip bgp summary', '/routing bgp session print', 'show bgp neighbor');
  r(B, '2. Detalhe de um vizinho (estado, timers, capacidades)', 'show ip bgp neighbors <ip>', 'show bgp neighbor <ip>', 'display bgp peer <ip> verbose', 'show ip bgp neighbor <ip>', '/routing bgp session print detail where remote.address=<ip>', 'show bgp neighbor <ip>');
  r(B, '3. Por que a sessão caiu (último erro e evento)', 'show ip bgp neighbors <ip> | include Last reset|notification', 'show bgp neighbor <ip> | match "Last State|Last Event|Last Error|Flap"', 'display bgp peer <ip> verbose | include Last|Error|Notification', '', '/routing bgp session print detail where remote.address=<ip>', 'show log match bgp');
  r(B, '4. Mensagens BGP nos logs', 'show logging | include BGP', 'show log messages | match "bgp|BGP|rpd" | last 50', 'display logbuffer | include BGP', 'show log | include BGP', '/log print where topics~"bgp"', 'show log match bgp');
  r(B, '5. A sessão fecha TCP/179? (alcançabilidade)', 'show tcp brief | include 179', 'show system connections | match 179', 'display tcp status | include 179', '', '/ip firewall connection print where dst-address~":179"', '');
  r(B, '6. Alcançar o IP do vizinho a partir do seu IP', 'ping <ip> source <meu-ip> repeat 5', 'ping <ip> source <meu-ip> rapid count 5', 'ping -a <meu-ip> <ip>', 'ping <ip> source <meu-ip>', '/ping <ip> src-address=<meu-ip> count=5', 'ping count 5 <ip> from <meu-ip>');
  r(B, '7. Rotas recebidas do vizinho (depois da política)', 'show ip bgp neighbors <ip> routes', 'show route receive-protocol bgp <ip>', 'display bgp routing-table peer <ip> received-routes', '', '/routing route print where belongs-to="bgp-IP-<ip>"', 'show bgp neighbor <ip> accepted-routes all');
  r(B, '8. Rotas recebidas e rejeitadas pela política (hidden)', 'show ip bgp neighbors <ip> received-routes', 'show route receive-protocol bgp <ip> hidden', '', '', '/routing route print where filtered and belongs-to="bgp-IP-<ip>"', 'show bgp neighbor <ip> rejected-routes all');
  r(B, '9. Rotas anunciadas ao vizinho', 'show ip bgp neighbors <ip> advertised-routes', 'show route advertising-protocol bgp <ip>', 'display bgp routing-table peer <ip> advertised-routes', '', '/routing bgp advertisements print where peer="<nome-da-sessao>"', 'show bgp neighbor <ip> transmitted-routes all');
  r(B, '10. Detalhe de um prefixo (melhor caminho, atributos)', 'show ip bgp <rede>/<prefixo>', 'show route <rede>/<prefixo> extensive', 'display bgp routing-table <rede> <prefixo>', '', '/routing route print detail where dst-address=<rede>/<prefixo>', 'show bgp routes detail network <rede>/<prefixo> exact');
  r(B, '11. Todas as rotas BGP (resumo)', 'show ip bgp', 'show route protocol bgp table inet.0 terse', 'display bgp routing-table', 'show ip bgp', '/ip route print where bgp', 'show bgp routes all');
  r(B, '12. Filtrar por AS de origem ou trânsito', 'show ip bgp regexp _<as>_', 'show route aspath-regex ".* <as> .*"', 'display bgp routing-table regular-expression <as>', '', '/routing route print where bgp.as-path~"<as>"', 'show bgp routes as-path "<as>"');
  r(B, '13. Filtrar por comunidade', 'show ip bgp community <comunidade>', 'show route community <comunidade>', 'display bgp routing-table community <comunidade>', '', '', 'show bgp routes community <comunidade>');
  r(B, '14. Grupos e peers por grupo', 'show ip bgp peer-group', 'show bgp group', 'display bgp group', '', '/routing bgp connection print', 'show bgp peer-group');
  r(B, '15. Contagem de rotas por tabela e protocolo', 'show ip route summary', 'show route summary', 'display ip routing-table statistics', 'show ip route summary', '/routing stats origin print', 'show iproute summary');
  r(B, '16. Política de importação/exportação aplicada', 'show route-map <nome>', 'show policy <nome>', 'display route-policy <nome>', '', '/routing filter rule print where chain=<nome>', 'show policy <nome>');
  r(B, '17. Testar uma política contra um prefixo', '', 'test policy <politica> <rede>/<prefixo>', '', '', '', '');
  r(B, '18. BFD (queda rápida de sessão)', 'show bfd neighbors', 'show bfd session', 'display bfd session all', '', '/routing bfd session print', 'show bfd session');
  r(B, '19. Rotas suprimidas por damping (flap)', 'show ip bgp dampening dampened-paths', 'show route damping suppressed', 'display bgp routing-table dampened', '', '', 'show bgp neighbor <ip> suppressed-routes all');
  r(B, '20. Reaplicar política sem derrubar a sessão (entrada)', 'clear ip bgp <ip> soft in', 'clear bgp neighbor <ip> soft-inbound', 'refresh bgp <ip> import', '', '/routing bgp session refresh <nome-da-sessao> afi=ip', 'configure bgp neighbor <ip> soft-reset in');
  r(B, '21. Reaplicar política sem derrubar a sessão (saída)', 'clear ip bgp <ip> soft out', 'clear bgp neighbor <ip> soft', 'refresh bgp <ip> export', '', '/routing bgp session resend <nome-da-sessao> afi=ip', 'configure bgp neighbor <ip> soft-reset out');
  r(B, '22. Reiniciar a sessão (derruba o vizinho)', 'clear ip bgp <ip>', 'clear bgp neighbor <ip>', 'reset bgp <ip>', '', '/routing bgp session stop <nome-da-sessao>\n/routing bgp session clear [find] flag=stopped', 'disable bgp neighbor <ip>\nenable bgp neighbor <ip>');
  r(B, '23. Debug/trace em arquivo (avançado, desligue depois)', 'debug ip bgp <ip> events\n(desligar: undebug all)', 'set protocols bgp traceoptions file bgp-trace size 10m files 3\nset protocols bgp traceoptions flag open detail\nset protocols bgp traceoptions flag update detail\nset protocols bgp traceoptions flag keepalive\ncommit\n(ver: show log bgp-trace)\n(desligar: delete protocols bgp traceoptions + commit)', 'debugging bgp event\n(desligar: undo debugging all)', '', '/system logging add topics=bgp,debug action=memory\n(desligar: /system logging remove [find topics~"bgp"])', '');

  // complementos
  r('Básico', 'Número de série e placas (inventário)', 'show inventory', 'show chassis hardware', 'display elabel', 'show platform', '/system routerboard print', 'show version');
  r('Básico', 'Ver o que mudou antes de salvar', 'show archive config differences nvram:startup-config system:running-config', 'show | compare', 'compare configuration', '', '/system history print', '');
  r('Básico', 'Desfazer a última mudança', '', 'rollback 1\nshow | compare\ncommit', 'rollback configuration last 1\n(VRP8)', 'rollback configuration 1\ncommit', '/undo', '');
  r('Interfaces', 'Erros na interface (CRC, perdas)', 'show interfaces <if> | include error|CRC', 'show interfaces <if> extensive | match error', 'display interface <if> | include CRC|Error', 'show interface <if> statistics', '/interface ethernet print stats where name=<if>', 'show ports <porta> rxerrors no-refresh');
  r('Interfaces', 'Zerar os contadores da interface', 'clear counters <if>', 'clear interfaces statistics <if>', 'reset counters interface <if>', '', '/interface reset-counters <if>', 'clear counters ports <porta>');
  r('Interfaces', 'Quando a interface caiu', 'show logging | include <if>', 'show interfaces <if> | match "Last flapped"', 'display interface <if> | include Last', 'show log | include <if>', '/interface print detail where name=<if>', 'show log match <porta>');
  r('Interfaces', 'Agregação de portas (LACP): estado', 'show etherchannel summary', 'show lacp interfaces', 'display eth-trunk', 'show link-aggregation', '/interface bonding monitor <bond>', 'show lacp');
  r('Interfaces', 'Criar agregação de portas (LACP)', 'interface <if>\nchannel-group <id> mode active', 'set interfaces <if> ether-options 802.3ad ae<id>\nset interfaces ae<id> aggregated-ether-options lacp active', 'interface Eth-Trunk <id>\nmode lacp\ntrunkport <if>', 'link-aggregation interface lag <id> mode active\nlink-aggregation interface lag <id> interface <if>', '/interface bonding add name=<bond> mode=802.3ad slaves=<if>', 'enable sharing <porta> grouping <portas> lacp');
  r('VLAN', 'Em qual porta está um MAC', 'show mac address-table address <mac>', 'show ethernet-switching table | match <mac>', 'display mac-address <mac>', 'show mac-address-table | include <mac>', '/interface bridge host print where mac-address=<mac>', 'show fdb <mac>');
  r('VLAN', 'Limpar a tabela de MACs', 'clear mac address-table dynamic', 'clear ethernet-switching table', 'undo mac-address dynamic', '', '', 'clear fdb');
  r('VLAN', 'Spanning tree (portas bloqueadas)', 'show spanning-tree blockedports', 'show spanning-tree interface', 'display stp brief', 'show spanning-tree', '/interface bridge port monitor [find]', 'show stpd s0 ports');
  r('Roteamento', 'Por onde sai um IP de destino', 'show ip route <ip>', 'show route <ip>', 'display ip routing-table <ip>', 'show ip route <ip>', '/ip route check dst-ip=<ip>', 'rtlookup <ip>');
  r('Roteamento', 'Interfaces com OSPF', 'show ip ospf interface brief', 'show ospf interface', 'display ospf interface', '', '/routing ospf interface print', 'show ospf interfaces');
  r('Roteamento', 'VRRP (gateway redundante)', 'show vrrp brief', 'show vrrp summary', 'display vrrp brief', '', '/interface vrrp print', 'show vrrp');
  r('MPLS', 'Vizinhos LDP', 'show mpls ldp neighbor', 'show ldp session', 'display mpls ldp session', 'show mpls ldp neighbor', '/mpls ldp neighbor print', 'show mpls ldp peer');
  r('MPLS', 'Circuitos L2VPN / VPLS', 'show mpls l2transport vc', 'show l2circuit connections', 'display mpls l2vc brief', '', '/interface vpls print', 'show l2vpn');
  r('IPv6', 'Endereços IPv6 das interfaces', 'show ipv6 interface brief', 'show interfaces terse | match inet6', 'display ipv6 interface brief', '', '/ipv6 address print', '');
  r('IPv6', 'Tabela de rotas IPv6', 'show ipv6 route', 'show route table inet6.0', 'display ipv6 routing-table', 'show ipv6 route', '/ipv6 route print', 'show iproute ipv6');
  r('IPv6', 'Vizinhos IPv6 (o ARP do IPv6)', 'show ipv6 neighbors', 'show ipv6 neighbors', 'display ipv6 neighbors', '', '/ipv6 neighbor print', 'show neighbor-discovery cache ipv6');
  r('IPv6', 'Sessões BGP IPv6', 'show bgp ipv6 unicast summary', 'show bgp summary', 'display bgp ipv6 peer', '', '/routing bgp session print', '');
  r('Diagnóstico', 'Testar o MTU do caminho (sem fragmentar)', 'ping <ip> size 1500 df-bit', 'ping <ip> size 1472 do-not-fragment count 5', 'ping -f -s 1472 <ip>', '', '/ping <ip> size=1500 do-not-fragment count=5', 'ping count 5 start-size 1472 dont-fragment <ip>');
  r('Diagnóstico', 'Ver quem está usando a banda agora', '', 'monitor traffic interface <if> no-resolve', '', '', '/tool torch <if>', '');
  r('Sistema e logs', 'Acompanhar os logs ao vivo', 'terminal monitor\n(parar: terminal no monitor)', 'monitor start messages\n(parar: monitor stop)', 'terminal monitor\nterminal logging', '', '/log print follow', '');
  r('Sistema e logs', 'Configurar servidor de hora (NTP)', 'ntp server <ip>', 'set system ntp server <ip>', 'ntp-service unicast-server <ip>', 'sntp client\nsntp server <ip>', '/system ntp client set enabled=yes servers=<ip>', 'configure sntp-client primary <ip>\nenable sntp-client');
  r('Backup e acesso', 'Ver filtros de acesso (ACL / firewall)', 'show access-lists', 'show configuration firewall', 'display acl all', '', '/ip firewall filter print', 'show access-list');

  // Extreme EXOS: comando equivalente de cada tarefa (por texto da tarefa)
  const EXT = {
    'Ver a configuração atual': 'show configuration',
    'Salvar a configuração': 'save configuration',
    'Entrar no modo de configuração': '(sem modo: digite direto)',
    'Versão e modelo do equipamento': 'show version',
    'Quem está logado agora': 'show session',
    'Reiniciar o equipamento': 'reboot',
    'Resumo das interfaces (estado e IP)': 'show ports information',
    'Descrição das interfaces': 'show ports description',
    'Detalhe de uma interface': 'show ports <porta> information detail',
    'Colocar descrição na interface': 'configure ports <porta> description-string <texto>',
    'Desligar uma interface': 'disable ports <porta>',
    'Ligar uma interface': 'enable ports <porta>',
    'Configurar endereço IP': 'configure vlan <vlan> ipaddress <ip> <mascara>',
    'Tráfego em tempo real': 'show ports <porta> utilization',
    'Sinal óptico do SFP (DDM)': 'show ports <porta> transceiver information detail',
    'Ver as VLANs': 'show vlan',
    'Criar uma VLAN': 'create vlan <nome> tag <id>',
    'Porta de acesso (sem tag)': 'configure vlan <nome> add ports <porta> untagged',
    'Porta tronco (com tag)': 'configure vlan <nome> add ports <porta> tagged',
    'Tabela de MACs': 'show fdb',
    'Tabela de rotas': 'show iproute',
    'Rota estática': 'configure iproute add <rede>/<prefixo> <gateway>',
    'Vizinhos OSPF': 'show ospf neighbor',
    'Sessões BGP': 'show bgp neighbor',
    'Tabela ARP': 'show iparp',
    'Ping': 'ping <ip>',
    'Traceroute': 'traceroute <ip>',
    'Vizinhos LLDP': 'show lldp neighbors',
    'Vizinhos CDP (só Cisco)': 'show edp ports all   (EDP, do Extreme)',
    'Ver os logs': 'show log',
    'Uso de CPU': 'show cpu-monitoring',
    'Uso de memória': 'show memory',
    'Temperatura e energia': 'show temperature\nshow power',
    'Tempo ligado (uptime)': 'show switch',
    'Relógio e NTP': 'show sntp-client',
    'Backup da configuração (TFTP/arquivo)': 'upload configuration <ip> <arquivo> vr VR-Mgmt',
    'Criar usuário administrador': 'create account admin <user> <senha>',
    'Ligar o SSH': 'enable ssh2',
  };
  for (const x of rows) if (x.extreme === undefined) x.extreme = EXT[x.task] || '';

  // Explicação de cada tarefa: [o que faz, o que olhar no resultado, risco]
  // risco: nada = só mostra informação | 'muda' = altera a configuração ou zera dados | 'derruba' = pode cortar tráfego ou o seu acesso
  const HELP = {
    'Ver a configuração atual': ['Mostra tudo o que está configurado e valendo agora no equipamento.', 'Procure a parte que interessa (interface, vlan, bgp). Bom para comparar com um equipamento igual que funciona.'],
    'Salvar a configuração': ['Grava a configuração para ela continuar depois de reiniciar. No Juniper e no Datacom é também o que faz a mudança valer.', 'Sem salvar, uma queda de energia desfaz o que você fez. Se aparecer erro no commit, nada foi aplicado: leia a linha apontada.', 'muda'],
    'Entrar no modo de configuração': ['Passa do modo de consulta para o modo em que dá para alterar o equipamento.', 'O texto antes do cursor muda, por exemplo de # para (config)#. É o sinal de que o próximo comando altera o equipamento.'],
    'Sair do modo de configuração': ['Volta para o modo de consulta.', 'No Juniper e no Datacom, se avisar que há mudanças sem commit, elas ainda não estão valendo.'],
    'Versão e modelo do equipamento': ['Mostra modelo, versão do sistema e, em vários fabricantes, há quanto tempo está ligado.', 'Anote modelo e versão antes de abrir chamado ou atualizar: os comandos podem mudar de uma versão para outra.'],
    'Quem está logado agora': ['Lista os usuários conectados no equipamento e de qual IP vieram.', 'Um IP ou usuário que você não reconhece merece atenção: troque a senha e restrinja o acesso.'],
    'Reiniciar o equipamento': ['Desliga e liga de novo o equipamento.', 'Todos os clientes que passam por ele ficam fora por alguns minutos. Salve a configuração antes e avise a equipe.', 'derruba'],
    'Número de série e placas (inventário)': ['Mostra o número de série e as placas instaladas.', 'Use o serial para garantia e chamado. Placa que falta na lista pode estar mal encaixada ou queimada.'],
    'Ver o que mudou antes de salvar': ['Compara o que você alterou com o que está salvo.', 'Linhas com + entram e linhas com - saem. Se aparecer algo que você não fez, pare e confira. No MikroTik mostra o histórico das últimas ações.'],
    'Desfazer a última mudança': ['Volta a configuração para como estava antes da última alteração.', 'Desfaz a última mudança mesmo que tenha sido feita por outra pessoa. Confira o que vai voltar antes de confirmar.', 'derruba'],

    'Resumo das interfaces (estado e IP)': ['Lista todas as portas com o estado de cada uma.', 'up/up = funcionando. "administratively down" ou "disabled" = alguém desligou. up/down = o cabo está ligado, mas o outro lado não conversa. down/down = sem sinal: cabo, SFP ou o outro lado desligado.'],
    'Descrição das interfaces': ['Mostra o nome dado a cada porta, normalmente o cliente ou o enlace ligado nela.', 'Serve para achar a porta certa antes de mexer. Porta em uso sem descrição vale a pena identificar.'],
    'Detalhe de uma interface': ['Mostra velocidade, duplex, tráfego e erros de uma porta.', 'Velocidade menor que a esperada (ex.: 100 em vez de 1000) indica cabo ruim. "half duplex" é problema. Contador de erros subindo indica cabo, conector ou SFP com defeito.'],
    'Colocar descrição na interface': ['Dá um nome para a porta. Não afeta o tráfego.', 'Use um padrão com cliente, cidade e circuito, para qualquer um da equipe entender.', 'muda'],
    'Desligar uma interface': ['Desativa a porta por software, como se tirasse o cabo.', 'Tudo o que passa por ela para na hora. Se for a porta por onde você está conectado, você perde o acesso.', 'derruba'],
    'Ligar uma interface': ['Ativa de novo uma porta que estava desligada.', 'Depois confira se o estado virou up. Se continuar down, o problema é físico ou do outro lado.', 'muda'],
    'Configurar endereço IP': ['Coloca um IP na interface.', 'Em interface que já tem IP, no Cisco e no Huawei o novo substitui o antigo. Se for o IP por onde você acessa, a conexão cai. No Datacom o IP fica numa interface L3 ligada à VLAN.', 'derruba'],
    'Tráfego em tempo real': ['Mostra quanto está passando pela porta agora.', 'Compare com a capacidade da porta: acima de uns 80 a 90% já causa lentidão. Zero em um dos sentidos indica problema de ida ou de volta.'],
    'Sinal óptico do SFP (DDM)': ['Mostra a potência da luz que o SFP transmite (TX) e recebe (RX), em dBm.', 'Quanto mais negativo o RX, mais fraco o sinal. O limite depende do SFP: compare com o "low alarm" mostrado no próprio resultado. -40 ou "-inf" quer dizer que não chega luz: fibra rompida, invertida ou o outro lado desligado.'],
    'Erros na interface (CRC, perdas)': ['Mostra os pacotes que chegaram estragados ou foram descartados na porta.', 'CRC ou "input errors" subindo = problema físico (cabo, conector sujo, SFP). "output drops" subindo = porta lotada. Rode duas vezes com um minuto de intervalo: o que importa é se está aumentando.'],
    'Zerar os contadores da interface': ['Volta os contadores de tráfego e erro para zero. Não interrompe o tráfego.', 'Bom para saber se o erro é de agora ou antigo: zere, espere alguns minutos e olhe de novo. Anote os valores antes.', 'muda'],
    'Quando a interface caiu': ['Mostra quando a porta mudou de estado pela última vez, ou os registros dela no log.', 'Várias quedas seguidas (flap) apontam cabo, SFP ou energia do outro lado. Compare o horário com a reclamação do cliente.'],
    'Agregação de portas (LACP): estado': ['Mostra os grupos de portas que trabalham juntas como se fossem uma só.', 'Todas as portas do grupo devem aparecer ativas: "P" no Cisco, "Selected" no Huawei, "Collecting distributing" no Juniper. Porta fora do grupo reduz a capacidade; confira o LACP e a velocidade nos dois lados.'],
    'Criar agregação de portas (LACP)': ['Junta duas ou mais portas para somar capacidade e ter redundância.', 'As portas precisam ter a mesma velocidade, e o outro lado precisa do mesmo LACP. Durante a mudança o enlace pode cair: faça primeiro no lado mais distante.', 'derruba'],

    'Ver as VLANs': ['Lista as VLANs que existem e em quais portas estão.', 'A VLAN do cliente precisa existir em todos os switches do caminho, e a porta certa precisa aparecer nela.'],
    'Criar uma VLAN': ['Cria a VLAN no equipamento. Sozinha ela ainda não leva tráfego: falta colocar nas portas.', 'Confira antes se o número já não está em uso por outro cliente.', 'muda'],
    'Porta de acesso (sem tag)': ['Coloca a porta em uma única VLAN, sem etiqueta. É o normal para ligar computador, roteador do cliente ou câmera.', 'Se o cliente não navega, confira se a VLAN é a certa. Mudar a VLAN de uma porta em uso corta quem está nela.', 'derruba'],
    'Porta tronco (com tag)': ['Deixa várias VLANs passarem pela mesma porta, cada uma com sua etiqueta. Usado entre switches e roteadores.', 'Cuidado no Cisco: sem a palavra "add", a lista nova substitui a antiga e derruba as outras VLANs do enlace. Se quer só acrescentar uma, use "allowed vlan add".', 'derruba'],
    'Tabela de MACs': ['Mostra quais equipamentos (MAC) o switch enxerga e em qual porta.', 'MAC do cliente ausente = o tráfego dele não chega aqui. O mesmo MAC trocando de porta toda hora = provável loop.'],
    'Em qual porta está um MAC': ['Acha a porta onde um equipamento está ligado, pelo MAC.', 'Se a porta for um enlace para outro switch, repita o comando nele até chegar na porta final. No Huawei escreva o MAC como xxxx-xxxx-xxxx; no Cisco, xxxx.xxxx.xxxx.'],
    'Limpar a tabela de MACs': ['Faz o switch esquecer os MACs e aprender tudo de novo.', 'Costuma se refazer em segundos, com um pico curto de tráfego. Útil depois de trocar um equipamento de porta. No Huawei, entre antes em system-view.', 'muda'],
    'Spanning tree (portas bloqueadas)': ['Mostra a proteção contra loop e quais portas ela bloqueou.', 'Uma porta bloqueada em anel é normal: ela é a reserva. Porta que não deveria estar bloqueada, ou que muda de estado toda hora, indica loop ou enlace caindo.'],

    'Tabela de rotas': ['Mostra para onde o equipamento manda cada rede.', 'Procure a rota padrão (0.0.0.0/0): sem ela, em geral não há saída para a internet. A letra ou o nome ao lado diz a origem (estática, OSPF, BGP).'],
    'Rota estática': ['Ensina manualmente o caminho para uma rede.', 'O gateway precisa responder ping a partir deste equipamento. Rota errada pode desviar o tráfego de outros clientes.', 'derruba'],
    'Por onde sai um IP de destino': ['Diz qual rota e qual interface serão usadas para chegar em um IP.', 'Se a resposta for a rota padrão, não há rota específica para esse destino. Se vier vazia, o equipamento não sabe chegar lá.'],
    'Vizinhos OSPF': ['Lista os roteadores com quem este troca rotas por OSPF.', '"Full" = está certo ("2-Way" também é normal entre roteadores que não são DR/BDR). Preso em "ExStart/Exchange" quase sempre é MTU diferente. "Init" = só um lado escuta. Lista vazia: confira área, máscara, timers e autenticação.'],
    'Interfaces com OSPF': ['Mostra em quais interfaces o OSPF está ligado, com área e custo.', 'Se a interface não aparece, falta ativar o OSPF nela. A área e os timers precisam ser iguais nos dois lados.'],
    'Sessões BGP': ['Mostra os vizinhos BGP e se a sessão está de pé.', 'No Cisco, se a última coluna é um número, a sessão está de pé e o número é a quantidade de rotas. "Active", "Connect" ou "Idle" quer dizer que não fechou.'],
    'Tabela ARP': ['Liga cada IP ao seu MAC na rede local.', 'IP do cliente ausente ou "incomplete" = ele não responde: desligado, VLAN errada ou IP errado. Dois IPs com o mesmo MAC pode ser normal em roteador.'],
    'VRRP (gateway redundante)': ['Mostra qual roteador está atendendo o gateway virtual e qual está de reserva.', 'O certo é um só como Master e os outros Backup. Dois Master ao mesmo tempo = um não enxerga o outro pela VLAN.'],

    'Vizinhos LDP': ['Mostra os vizinhos com quem o MPLS troca etiquetas.', 'O estado deve ser "Operational". Se não aparece, confira primeiro o OSPF ou IS-IS e se as loopbacks se alcançam.'],
    'Circuitos L2VPN / VPLS': ['Mostra os circuitos de camada 2 levados pelo MPLS, como os de clientes ponto a ponto.', 'UP = funcionando. DOWN: confira LDP, MTU igual nas duas pontas e se a porta do cliente está de pé.'],

    'Endereços IPv6 das interfaces': ['Lista os IPv6 de cada interface.', 'Endereço que começa com fe80 é local e aparece sozinho. O de uso real normalmente começa com 2.'],
    'Tabela de rotas IPv6': ['Mostra para onde vai cada rede IPv6.', 'Procure a rota ::/0, que é a rota padrão do IPv6. Sem ela, em geral não há saída.'],
    'Vizinhos IPv6 (o ARP do IPv6)': ['Liga cada IPv6 ao MAC na rede local.', '"Reachable" ou "Stale" é normal. "Incomplete" = o vizinho não responde.'],
    'Sessões BGP IPv6': ['Mostra os vizinhos BGP que trocam rotas IPv6.', 'O IPv4 pode estar de pé e o IPv6 caído: são sessões separadas na maioria das operadoras.'],

    'Ping': ['Testa se um IP responde e em quanto tempo.', 'Perda de 0% é o esperado. Perda ou tempo variando muito indica enlace ruim ou lotado. Sem resposta nem sempre é defeito: o destino pode bloquear ping. No Cisco, o 1º pacote perdido costuma ser só o ARP.'],
    'Traceroute': ['Mostra cada roteador do caminho até o destino.', 'Asterisco (*) no meio não é problema se os seguintes respondem. O defeito costuma estar no ponto em que o tempo sobe e continua alto até o final, ou depois do último que respondeu.'],
    'Vizinhos LLDP': ['Mostra quais equipamentos estão ligados em cada porta e em qual porta deles.', 'Ótimo para descobrir a topologia. Se não aparece nada, o LLDP pode estar desligado em um dos lados.'],
    'Vizinhos CDP (só Cisco)': ['O mesmo que o LLDP, no protocolo próprio da Cisco (no Extreme, o EDP).', 'Só enxerga equipamentos que falam o mesmo protocolo.'],
    'Testar o MTU do caminho (sem fragmentar)': ['Manda pacotes de 1500 bytes proibindo que sejam divididos, para ver se o caminho aceita o tamanho cheio.', 'Se o ping normal responde e este não, há MTU menor no caminho (PPPoE, túnel, MPLS). Sintoma típico: alguns sites não abrem. Vá diminuindo o tamanho até responder.'],
    'Ver quem está usando a banda agora': ['Mostra ao vivo os IPs que estão passando pela interface.', 'Procure o IP com a maior taxa. No Juniper só aparece o tráfego do próprio roteador. No MikroTik, o Torch desliga o fast path enquanto roda: evite deixar aberto em roteador carregado.'],

    'Ver os logs': ['Mostra o histórico de acontecimentos do equipamento.', 'Procure o horário da reclamação e leia o que veio logo antes: porta caindo, vizinho perdido, falta de energia, login.'],
    'Acompanhar os logs ao vivo': ['Mostra os acontecimentos na tela conforme acontecem.', 'Se passar muita coisa, use o comando de parar que está na observação.'],
    'Uso de CPU': ['Mostra quanto do processador está em uso.', 'Picos curtos são normais. Acima de uns 80% o tempo todo deixa o equipamento lento e pode derrubar BGP e OSPF. Veja qual processo lidera: pode ser loop ou ataque.'],
    'Uso de memória': ['Mostra a memória usada e a livre.', 'O importante é a tendência: se a memória livre só diminui ao longo dos dias, pode ser defeito do software. Tabela BGP completa consome muita memória.'],
    'Temperatura e energia': ['Mostra temperatura, ventoinhas e fontes.', 'Tudo deve estar OK/Normal. Ventoinha parada ou fonte com falha: troque antes que o equipamento desligue sozinho.'],
    'Tempo ligado (uptime)': ['Mostra há quanto tempo o equipamento está ligado.', 'Tempo curto que você não esperava = ele reiniciou sozinho: verifique energia, temperatura e os logs.'],
    'Relógio e NTP': ['Mostra se a hora está sincronizada com um servidor.', 'Hora errada deixa os logs inúteis para investigar e atrapalha certificados. Procure "synchronized" ou "synced".'],
    'Configurar servidor de hora (NTP)': ['Define de onde o equipamento pega a hora certa.', 'Pode levar alguns minutos para sincronizar. O equipamento precisa alcançar esse IP.', 'muda'],

    'Backup da configuração (TFTP/arquivo)': ['Copia a configuração para fora do equipamento ou para um arquivo.', 'O NetDeck tem um servidor TFTP pronto no menu ⋯. No Juniper e no MikroTik o arquivo fica no próprio equipamento: baixe depois por SFTP. Confira o tamanho do arquivo no final.'],
    'Aplicar mudança com volta automática': ['Aplica a mudança e desfaz sozinho se você não confirmar a tempo. É o seguro para mexer em equipamento distante.', 'Se perder o acesso, é só esperar: ele volta sozinho. Se deu certo, confirme antes do prazo. No Cisco funciona reiniciando o equipamento: não salve antes de testar e lembre do "reload cancel".', 'derruba'],
    'Criar usuário administrador': ['Cria um usuário com acesso total.', 'Use uma senha forte e um usuário por pessoa. O comando com a senha pode ficar no histórico e no log da sessão.', 'muda'],
    'Ligar o SSH': ['Ativa o acesso remoto criptografado, no lugar do Telnet.', 'Teste o SSH em outra aba antes de fechar esta. No Cisco, "transport input ssh" desliga o Telnet: se o SSH não funcionar, você fica sem acesso.', 'derruba'],
    'Ver filtros de acesso (ACL / firewall)': ['Mostra as regras que permitem ou bloqueiam tráfego.', 'A ordem importa: vale a primeira regra que combina. Contador subindo em uma regra de bloqueio mostra o que está sendo barrado.'],

    '1. Resumo das sessões (estado e prefixos)': ['Primeiro passo: mostra todos os vizinhos BGP e o estado de cada um.', 'Established (ou um número de rotas, no Cisco) = de pé. Active/Connect = tentando e não consegue: vá ao passo 5. Idle = parado: vizinho desligado, sem rota ou bloqueado por limite de prefixos. No MikroTik, a letra E = estabelecida.'],
    '2. Detalhe de um vizinho (estado, timers, capacidades)': ['Mostra tudo sobre um vizinho: AS, tempos, há quanto tempo está de pé e quantas rotas trocou.', 'Confira se o AS remoto e os IPs batem com o combinado. Zero rotas aceitas com a sessão de pé aponta para o filtro.'],
    '3. Por que a sessão caiu (último erro e evento)': ['Mostra o motivo da última queda.', '"Hold timer expired" = o enlace falhou ou lotou. "Cease / maximum prefixes" = passou do limite de rotas. "Bad peer AS" = AS configurado errado. "Admin shutdown" = alguém desligou do outro lado.'],
    '4. Mensagens BGP nos logs': ['Lista as quedas e subidas de BGP com horário.', 'Veja se a porta caiu no mesmo segundo: se sim, o problema é o enlace, não o BGP.'],
    '5. A sessão fecha TCP/179? (alcançabilidade)': ['O BGP usa a porta TCP 179. Aqui você vê se a conexão chega a abrir.', '"ESTABLISHED" = a rede está boa. "SYN" parado = o outro lado não responde: firewall, IP errado ou sem rota.'],
    '6. Alcançar o IP do vizinho a partir do seu IP': ['Faz o ping saindo do mesmo IP usado na sessão BGP.', 'Precisa responder dos dois lados. Se falha só com esse IP de origem, o outro lado não tem rota de volta para ele.'],
    '7. Rotas recebidas do vizinho (depois da política)': ['Mostra as rotas que vieram desse vizinho.', 'Lista vazia com sessão de pé: ou o vizinho não anuncia, ou o seu filtro barra tudo (veja o passo 8). No Juniper e no Huawei este comando mostra o que chegou antes do filtro.'],
    '8. Rotas recebidas e rejeitadas pela política (hidden)': ['Mostra o que o vizinho mandou e o seu filtro recusou.', 'Se a rota que falta está aqui, o problema é o seu filtro. No Cisco só funciona com "soft-reconfiguration inbound" ligado, e mostra tudo o que chegou.'],
    '9. Rotas anunciadas ao vizinho': ['Mostra o que você está mandando para o vizinho.', 'Os seus prefixos precisam estar aqui. Se aparecer rota de outra operadora, você está vazando rotas: corrija o filtro de saída já.'],
    '10. Detalhe de um prefixo (melhor caminho, atributos)': ['Mostra todos os caminhos para uma rede e qual foi o escolhido.', 'O escolhido vem marcado como best, active ou *. Em geral decide nesta ordem: maior local-preference, menor AS-path, menor MED.'],
    '11. Todas as rotas BGP (resumo)': ['Lista todas as rotas aprendidas por BGP.', 'Com a tabela completa da internet são cerca de 1 milhão de linhas: prefira os passos 7 ou 10. Para interromper use q ou Ctrl+C.'],
    '12. Filtrar por AS de origem ou trânsito': ['Mostra só as rotas que passam por um determinado AS.', 'Útil para saber por qual operadora você chega em uma rede.'],
    '13. Filtrar por comunidade': ['Mostra só as rotas marcadas com uma comunidade (etiqueta no formato AS:valor).', 'Confirma se a etiqueta que você ou a operadora aplicou está mesmo na rota.'],
    '14. Grupos e peers por grupo': ['Mostra os grupos de vizinhos e quem está em cada um.', 'Uma mudança no grupo afeta todos os vizinhos dele. No MikroTik mostra as conexões configuradas.'],
    '15. Contagem de rotas por tabela e protocolo': ['Conta quantas rotas vieram de cada protocolo.', 'Uma queda brusca na quantidade de rotas BGP mostra que uma operadora caiu ou um filtro mudou.'],
    '16. Política de importação/exportação aplicada': ['Mostra as regras de um filtro de rotas.', 'As regras valem de cima para baixo. O que não combina com nenhuma costuma ser recusado no fim.'],
    '17. Testar uma política contra um prefixo': ['Simula o filtro com um prefixo, sem aplicar nada.', 'Diz quantos prefixos foram aceitos e recusados. Faça isso antes do commit.'],
    '18. BFD (queda rápida de sessão)': ['O BFD percebe a queda do enlace em menos de um segundo e avisa o BGP.', 'O estado deve ser Up. BFD caindo e voltando em enlace instável derruba o BGP junto.'],
    '19. Rotas suprimidas por damping (flap)': ['Mostra as rotas que ficaram de castigo por cair e voltar muitas vezes.', 'Elas voltam sozinhas depois de um tempo estáveis. Resolva a causa da oscilação antes de limpar.'],
    '20. Reaplicar política sem derrubar a sessão (entrada)': ['Pede ao vizinho as rotas de novo e passa pelo filtro atual, sem derrubar a sessão.', 'Use depois de mudar o filtro de entrada. Os caminhos podem mudar por alguns segundos.', 'muda'],
    '21. Reaplicar política sem derrubar a sessão (saída)': ['Reenvia as suas rotas ao vizinho com o filtro atual, sem derrubar a sessão.', 'Use depois de mudar o filtro de saída e confira o resultado no passo 9. Há relatos no fórum da MikroTik de versões 7 antigas em que isso parava a sessão: teste fora do horário de pico.', 'muda'],
    '22. Reiniciar a sessão (derruba o vizinho)': ['Derruba e refaz a sessão com o vizinho.', 'O tráfego por esse vizinho para até as rotas voltarem, o que pode levar minutos. Tente antes os passos 20 e 21. No MikroTik, o "clear" libera todas as sessões que estavam paradas.', 'derruba'],
    '23. Debug/trace em arquivo (avançado, desligue depois)': ['Registra cada mensagem BGP trocada, para investigar casos difíceis.', 'Pode deixar o equipamento lento ou encher a memória. Ligue por poucos minutos e desligue: o comando para desligar está na observação.', 'muda'],
  };
  for (const x of rows) { const [what, look, risk] = HELP[x.task] || ['', '', '']; Object.assign(x, { what, look, risk: risk || '' }); }

  // DmOS: comandos conferidos na coleção Ansible oficial da Datacom. Os outros precisam ser confirmados com "?" no equipamento.
  const DMOS_OK = new Set(['Ver a configuração atual', 'Criar uma VLAN', 'Porta de acesso (sem tag)', 'Porta tronco (com tag)', 'Configurar endereço IP', 'Criar usuário administrador',
    'Criar agregação de portas (LACP)', 'Configurar servidor de hora (NTP)', 'Número de série e placas (inventário)', 'Salvar a configuração', 'Entrar no modo de configuração', 'Sair do modo de configuração']);
  const isChecked = (row, vendor) => vendor !== 'datacom' || DMOS_OK.has(row.task);

  // Roteiros: do sintoma para os passos, na ordem em que vale a pena olhar
  const PROBLEMS = [
    { name: 'Cliente sem internet', tasks: ['Resumo das interfaces (estado e IP)', 'Detalhe de uma interface', 'Em qual porta está um MAC', 'Ver as VLANs', 'Tabela ARP', 'Ping', 'Por onde sai um IP de destino'] },
    { name: 'Porta ou enlace caiu', tasks: ['Resumo das interfaces (estado e IP)', 'Quando a interface caiu', 'Sinal óptico do SFP (DDM)', 'Erros na interface (CRC, perdas)', 'Vizinhos LLDP', 'Ver os logs'] },
    { name: 'Lento ou com perda de pacotes', tasks: ['Tráfego em tempo real', 'Erros na interface (CRC, perdas)', 'Zerar os contadores da interface', 'Sinal óptico do SFP (DDM)', 'Uso de CPU', 'Ping', 'Traceroute', 'Ver quem está usando a banda agora'] },
    { name: 'Alguns sites não abrem', tasks: ['Testar o MTU do caminho (sem fragmentar)', 'Ping', 'Traceroute', 'Por onde sai um IP de destino', 'Tabela de rotas IPv6', 'Ver filtros de acesso (ACL / firewall)'] },
    { name: 'BGP não sobe ou caiu', tasks: ['1. Resumo das sessões (estado e prefixos)', '3. Por que a sessão caiu (último erro e evento)', '4. Mensagens BGP nos logs', '6. Alcançar o IP do vizinho a partir do seu IP', '5. A sessão fecha TCP/179? (alcançabilidade)', '2. Detalhe de um vizinho (estado, timers, capacidades)'] },
    { name: 'BGP de pé, mas falta rota', tasks: ['7. Rotas recebidas do vizinho (depois da política)', '8. Rotas recebidas e rejeitadas pela política (hidden)', '9. Rotas anunciadas ao vizinho', '10. Detalhe de um prefixo (melhor caminho, atributos)', '16. Política de importação/exportação aplicada', '20. Reaplicar política sem derrubar a sessão (entrada)'] },
    { name: 'OSPF não fecha', tasks: ['Vizinhos OSPF', 'Interfaces com OSPF', 'Resumo das interfaces (estado e IP)', 'Ping', 'Testar o MTU do caminho (sem fragmentar)', 'Ver os logs'] },
    { name: 'Suspeita de loop', tasks: ['Uso de CPU', 'Tabela de MACs', 'Spanning tree (portas bloqueadas)', 'Tráfego em tempo real', 'Ver os logs'] },
    { name: 'Equipamento lento ou reiniciando', tasks: ['Tempo ligado (uptime)', 'Uso de CPU', 'Uso de memória', 'Temperatura e energia', 'Ver os logs', 'Versão e modelo do equipamento'] },
    { name: 'Antes de mexer (mudança segura)', tasks: ['Backup da configuração (TFTP/arquivo)', 'Quem está logado agora', 'Aplicar mudança com volta automática', 'Ver o que mudou antes de salvar', 'Salvar a configuração', 'Desfazer a última mudança'] },
  ];

  // Campos <assim> dos comandos: nome amigável e exemplo
  const VAR_INFO = {
    if: ['Interface', 'ex.: GigabitEthernet0/1'], porta: ['Porta', 'ex.: 1:24'], portas: ['Portas do grupo', 'ex.: 1:1,1:2'], ip: ['IP', 'ex.: 10.0.0.1'], 'meu-ip': ['Meu IP (origem)', 'ex.: 10.0.0.2'],
    mascara: ['Máscara', 'ex.: 255.255.255.0'], prefixo: ['Prefixo (/)', 'ex.: 24'], rede: ['Rede', 'ex.: 10.0.0.0'], gateway: ['Gateway', 'ex.: 10.0.0.1'], id: ['Número (VLAN / grupo)', 'ex.: 100'], ids: ['VLANs', 'ex.: 10,20'],
    vlan: ['Nome da VLAN', 'ex.: clientes'], nome: ['Nome', 'ex.: CLIENTES'], texto: ['Descrição', 'ex.: CLIENTE-X'], bridge: ['Bridge', 'ex.: bridge1'], bond: ['Bonding', 'ex.: bond1'], mac: ['MAC', 'ex.: 00:11:22:33:44:55'],
    arquivo: ['Arquivo', 'ex.: backup.cfg'], user: ['Usuário', 'ex.: joao'], senha: ['Senha', ''], as: ['AS', 'ex.: 65000'], comunidade: ['Comunidade', 'ex.: 65000:100'], politica: ['Política', 'ex.: IMPORTA-X'], 'nome-da-sessao': ['Nome da sessão BGP', 'ex.: operadora-1'],
  };
  const VAR = /<([a-z][a-z-]*)>/g;
  const vars = (cmd) => [...new Set([...String(cmd).matchAll(VAR)].map((m) => m[1]))];
  const fill = (cmd, values) => String(cmd).replace(VAR, (all, k) => (values && String(values[k] || '').trim()) || all); // vazio continua como <campo>

  // Observações "(…)" ajudam a ler, mas não são comando: não podem ir para o equipamento
  const isNote = (l) => /^\s*\(.*\)\s*$/.test(l);
  const TAIL = /\s{2,}\(([^()]*)\)\s*$/;
  const notes = (cmd) => String(cmd).split('\n').flatMap((l) => (isNote(l) ? [l.trim().slice(1, -1)] : TAIL.test(l) ? [TAIL.exec(l)[1]] : []));
  const toSend = (cmd) => String(cmd).split(/\r?\n/).filter((l) => l.trim() && !isNote(l)).map((l) => l.replace(TAIL, '').trimEnd()).join('\n');

  // Máscara e prefixo são a mesma informação: preencher um preenche o outro
  const prefixToMask = (p) => { const n = Number(p); if (!/^\d{1,2}$/.test(String(p).trim()) || n > 32) return ''; return [0, 1, 2, 3].map((i) => 256 - 2 ** (8 - Math.min(8, Math.max(0, n - i * 8)))).join('.'); };
  const maskToPrefix = (m) => { for (let i = 0; i <= 32; i++) if (prefixToMask(i) === String(m).trim()) return String(i); return ''; };
  function syncMask(values, changed) {
    if (changed === 'prefixo') { const m = prefixToMask(values.prefixo || ''); if (m) values.mascara = m; }
    if (changed === 'mascara') { const p = maskToPrefix(values.mascara || ''); if (p) values.prefixo = p; }
    return values;
  }

  // Busca: sem acento, em qualquer ordem, por tarefa, explicação ou comando de QUALQUER fabricante; entende o jeito comum de falar
  const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const WORDS = { luz: 'optico', fibra: 'optico', potencia: 'optico', sfp: 'optico', gbic: 'optico', senha: 'usuario', hora: 'ntp', relogio: 'ntp', velocidade: 'trafego', banda: 'trafego', consumo: 'trafego', serial: 'serie', vizinho: 'vizinhos', reboot: 'reiniciar', restart: 'reiniciar', loop: 'loop', lag: 'agregacao', bonding: 'agregacao', trunk: 'tronco', firewall: 'acl', processador: 'cpu' };
  const cache = new Map();
  const hay = (x) => { if (!cache.has(x)) cache.set(x, { title: norm(x.task + ' ' + x.cat), all: norm([x.task, x.cat, x.what, x.look, ...V.map((v) => x[v.id])].join(' ')) }); return cache.get(x); };
  function search(query, list = rows) {
    const terms = norm(query).split(/\s+/).filter((t) => t && !/^(de|do|da|o|a|os|as|em|no|na|para|como|que|um|uma|ver)$/.test(t));
    if (!terms.length) return list.slice();
    const has = (text, t) => text.includes(t) || (WORDS[t] && text.includes(WORDS[t]));
    const phrase = norm(query).trim();
    const score = (x) => { const y = hay(x); return (V.some((v) => norm(x[v.id]).split('\n').includes(phrase)) ? 100 : 0) + terms.filter((t) => has(y.title, t)).length; };
    return list.filter((x) => terms.every((t) => has(hay(x).all, t))).map((x, i) => [score(x), i, x]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((y) => y[2]);
  }

  // Descobre o fabricante pelo texto da tela (mensagem de entrada, versão e formato do prompt). Sem certeza, devolve null.
  function detectVendor(text) {
    const t = String(text || '');
    const last = t.split('\n').map((l) => l.trim()).filter(Boolean).slice(-1)[0] || '';
    if (/^\[[^\]\s]+@[^\]]+\]( [^>]*)?>/.test(last)) return 'mikrotik'; // [admin@MikroTik] >
    if (/^<[\w.-]+>/.test(last) || /^\[[~*][\w.-]+\]/.test(last)) return 'huawei'; // <SW-01> ou [~SW-01]
    const br = /^\[[^\]@\s]+\]/.test(last); // [SW-01-GigabitEthernet0/0/1]: só vale se o <SW-01> já apareceu ("[Conectado]" é aviso do NetDeck)
    if (br && [...t.matchAll(/^<([\w.-]+)>/gm)].some((m) => last.startsWith('[' + m[1]))) return 'huawei';
    if (/^[\w.-]+@[\w.-]+>/.test(last)) return 'juniper'; // user@router>
    if (/^(\* )?(Slot-\d+ )?[\w.-]+\.\d+ [#>]/.test(last)) return 'extreme'; // sw-01.12 #
    const marks = [['mikrotik', /MikroTik RouterOS|MMM\s+MMM\s+KKK/i], ['juniper', /JUNOS/i], ['huawei', /Huawei (Versatile|Technologies)|\bVRP\b/i], ['datacom', /\bDmOS\b|DATACOM/i], ['extreme', /ExtremeXOS|Extreme Networks|Switch Engine/i], ['cisco', /Cisco (IOS|Internetwork|Nexus|Systems)|cisco WS-/i]];
    let best = null; let at = -1; // vale a marca mais recente na tela
    for (const [id, re] of marks) { const i = Math.max(...[...t.matchAll(new RegExp(re.source, 'gi'))].map((m) => m.index), -1); if (i > at) { at = i; best = id; } }
    return best;
  }

  // ---- Trava do multi-exec: o que está sendo enviado apaga, derruba ou reinicia alguma coisa? ----
  // Tira o prompt da linha da tela e devolve só o comando. Sem prompt reconhecido, devolve a linha inteira.
  const PROMPT = /^\s*(?:\*\s*)?(?:<[^>\s]+>|\[[^\]]+\](?:\s*[\w/ -]*>|\s*[#$])?|(?:Slot-\d+ )?[^\s#>$%]+\s?[#>$%])\s*/;
  const commandOf = (line) => String(line || '').replace(PROMPT, '').trim();

  // Acompanha o que foi digitado desde o último Enter. unknown = usou seta, Tab ou histórico: só a tela sabe a linha completa.
  const emptyLine = () => ({ text: '', unknown: false });
  function editLine(state, data) {
    let { text, unknown } = state;
    const plain = String(data).replace(/\x1b(?:\[[\d;?]*[ -/]*[@-~]|O.|.)?/g, () => { unknown = true; return ''; });
    for (const c of plain) {
      if (c === '\x7f' || c === '\b') text = text.slice(0, -1);
      else if (c === '\x15' || c === '\x18') text = ''; // Ctrl+U / Ctrl+X apagam a linha
      else if (c === '\x17') text = text.replace(/\S+\s*$/, '');
      else if (c === '\x03') { text = ''; unknown = false; }
      else if (c < ' ') unknown = true; // Tab completa, Ctrl+P volta no histórico...
      else text += c;
    }
    return { text, unknown };
  }

  const SAFE = [
    /^(sho\w*|disp\w*|dis|ping|tra\w*|more|cat|less|tail|grep|help|exit|quit|end|return|mon\w*)\b/i, // consulta
    /^sh\s/i, // "sh" sozinho, dentro da interface do Cisco, é shutdown
    /^(desc\w*|remark|comment|banner|alias|#|!)/i,
    /^(no|und?o?)\s+(shu\w*$|deb\w*|t(er\w*)?\s)/i, // ligar porta, desligar debug
    /\bprint\b/i, // consulta do MikroTik
  ];
  const RISKY = [
    [/^(no|und?o?)\s+\S/i, 'remove ou desfaz configuração'],
    [/^(del\w*|era\w*|format|rm|rmdir|dd|mkfs\S*|unc\w*|uns\w*|purge|wr\w*\s+er\w*)(\s|$)/i, 'apaga configuração ou arquivos'],
    [/^(shu\w*|sh)(\s|$)/i, 'desliga a interface ou o equipamento'],
    [/^(rel\w*|reb\w*|powero\w*|halt|init\s+[06])(\s|$)/i, 'reinicia ou desliga o equipamento'],
    [/^req\w*\s+sys\w*\s+(reb|hal|pow|zer|soft)/i, 'reinicia, apaga ou atualiza o equipamento'],
    [/^(res\w*|cle\w*)\s+(?!count|log|scr|lin)\S/i, 'zera dados ou derruba sessões'],
    [/^(roll\w*|def\w*\s+int\w*|loa\w*\s+(ov|rep|fac|upd)\w*|conf\w*\s+(rep|ov)\w*)/i, 'troca a configuração atual'],
    [/\ball\w*\s+vl\w*\s+(\d|none)/i, 'troca a lista inteira de VLANs do tronco (faltou o "add")'],
    [/\bset\s+\[\s*find\s*\]/i, 'altera todos os itens da lista'],
    [/(^|[\s/])rem(o(ve?)?)?(\s|$)/i, 'remove itens'],
    [/\bdisa\w*(\s|$)|\bdisabled=yes|(^|[\s/])(shutdown|reboot|reset-configuration)(\s|$)/i, 'desliga ou reinicia alguma coisa'],
    [/^(systemctl|service)\b.*\b(stop|restart|disable)\b/i, 'para um serviço'],
  ];
  // Devolve o motivo ("remove ou desfaz configuração") ou '' quando não há risco conhecido.
  function danger(line, vendor) {
    for (const part of String(line || '').split(/;|&&/)) {
      const c = part.trim().replace(/^((sudo|do|run)\s+)+/i, '');
      if (!c) continue;
      if (vendor === 'extreme' && /^dis\w*\s/i.test(c)) return 'desliga alguma coisa'; // no EXOS "dis" é disable, não display
      if (SAFE.some((re) => re.test(c))) continue;
      const hit = RISKY.find(([re]) => re.test(c));
      if (hit) return hit[1];
    }
    return '';
  }

  const data = { vendors: V, rows, cats: [...new Set(rows.map((x) => x.cat))], problems: PROBLEMS, varInfo: VAR_INFO, vars, fill, notes, toSend, search, detectVendor, maskToPrefix, prefixToMask, syncMask, isChecked, commandOf, emptyLine, editLine, danger };
  if (typeof module !== 'undefined' && module.exports) module.exports = data; else root.CMD_GUIDE = data;
})(typeof window !== 'undefined' ? window : globalThis);
