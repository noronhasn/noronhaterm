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
  r('Básico', 'Entrar no modo de configuração', 'configure terminal', 'configure', 'system-view', 'configure', '');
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
  r('Interfaces', 'Configurar endereço IP', 'interface <if>\nip address <ip> <mascara>', 'set interfaces <if> unit 0 family inet address <ip>/<prefixo>', 'interface <if>\nip address <ip> <mascara>', 'interface <if>\nipv4 address <ip>/<prefixo>', '/ip address add address=<ip>/<prefixo> interface=<if>');
  r('Interfaces', 'Tráfego em tempo real', 'show interfaces <if> | include rate', 'monitor interface <if>', 'display interface <if> | include rate', 'show interface <if>', '/interface monitor-traffic <if>');
  r('Interfaces', 'Sinal óptico do SFP (DDM)', 'show interfaces transceiver detail', 'show interfaces diagnostics optics <if>', 'display transceiver interface <if> verbose', 'show interface <if> transceiver', '/interface ethernet monitor <if>');

  r('VLAN', 'Ver as VLANs', 'show vlan brief', 'show vlans', 'display vlan', 'show vlan', '/interface bridge vlan print');
  r('VLAN', 'Criar uma VLAN', 'vlan <id>\nname <nome>', 'set vlans <nome> vlan-id <id>', 'vlan <id>\ndescription <nome>', 'dot1q vlan <id>\nname <nome>', '/interface bridge vlan add bridge=<bridge> vlan-ids=<id> tagged=<if>');
  r('VLAN', 'Porta de acesso (sem tag)', 'interface <if>\nswitchport mode access\nswitchport access vlan <id>', 'set interfaces <if> unit 0 family ethernet-switching vlan members <id>', 'interface <if>\nport link-type access\nport default vlan <id>', 'interface <if>\nswitchport native-vlan <id>', '/interface bridge port add bridge=<bridge> interface=<if> pvid=<id>');
  r('VLAN', 'Porta tronco (com tag)', 'interface <if>\nswitchport mode trunk\nswitchport trunk allowed vlan <ids>', 'set interfaces <if> unit 0 family ethernet-switching interface-mode trunk vlan members [ <ids> ]', 'interface <if>\nport link-type trunk\nport trunk allow-pass vlan <ids>', 'interface <if>\nswitchport mode trunk', '/interface bridge vlan add bridge=<bridge> vlan-ids=<ids> tagged=<if>');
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
  r('Backup e acesso', 'Aplicar mudança com volta automática', 'reload in 10\n(cancela com: reload cancel)', 'commit confirmed 5', '', '', '(Modo seguro: Ctrl+X)');
  r('Backup e acesso', 'Criar usuário administrador', 'username <user> privilege 15 secret <senha>', 'set system login user <user> class super-user authentication plain-text-password', 'aaa\nlocal-user <user> password irreversible-cipher <senha>\nlocal-user <user> privilege level 15\nlocal-user <user> service-type ssh', 'aaa user <user> password <senha>', '/user add name=<user> password=<senha> group=full');
  r('Backup e acesso', 'Ligar o SSH', 'crypto key generate rsa modulus 2048\nip ssh version 2\nline vty 0 4\ntransport input ssh\nlogin local', 'set system services ssh', 'stelnet server enable\nrsa local-key-pair create', 'ssh server enable', '/ip service enable ssh');

  // BGP: diagnóstico passo a passo (Juniper em detalhe; os outros quando há comando equivalente)
  const B = 'BGP (troubleshooting)';
  r(B, '1. Resumo das sessões (estado e prefixos)', 'show ip bgp summary', 'show bgp summary', 'display bgp peer', '', '/routing bgp session print', '');
  r(B, '2. Detalhe de um vizinho (estado, timers, capacidades)', 'show ip bgp neighbors <ip>', 'show bgp neighbor <ip>', 'display bgp peer <ip> verbose', '', '/routing bgp session print detail where remote.address=<ip>', 'show bgp neighbor <ip>');
  r(B, '3. Por que a sessão caiu (último erro e evento)', 'show ip bgp neighbors <ip> | include Last reset|notification', 'show bgp neighbor <ip> | match "Last State|Last Event|Last Error|Flap"', 'display bgp peer <ip> verbose | include Last|Error|Notification', '', '', '');
  r(B, '4. Mensagens BGP nos logs', 'show logging | include BGP', 'show log messages | match "bgp|BGP|rpd" | last 50', 'display logbuffer | include BGP', '', '/log print where topics~"route"', 'show log match bgp');
  r(B, '5. A sessão fecha TCP/179? (alcançabilidade)', 'show tcp brief | include 179', 'show system connections | match 179', 'display tcp status | include 179', '', '', '');
  r(B, '6. Alcançar o IP do vizinho a partir do seu IP', 'ping <ip> source <meu-ip> repeat 5', 'ping <ip> source <meu-ip> rapid count 5', 'ping -a <meu-ip> <ip>', '', '/ping <ip> src-address=<meu-ip> count=5', 'ping <ip> from <meu-ip>');
  r(B, '7. Rotas recebidas do vizinho (depois da política)', 'show ip bgp neighbors <ip> routes', 'show route receive-protocol bgp <ip>', 'display bgp routing-table peer <ip> received-routes', '', '', '');
  r(B, '8. Rotas recebidas e rejeitadas pela política (hidden)', 'show ip bgp neighbors <ip> received-routes', 'show route receive-protocol bgp <ip> hidden', '', '', '', '');
  r(B, '9. Rotas anunciadas ao vizinho', 'show ip bgp neighbors <ip> advertised-routes', 'show route advertising-protocol bgp <ip>', 'display bgp routing-table peer <ip> advertised-routes', '', '', '');
  r(B, '10. Detalhe de um prefixo (melhor caminho, atributos)', 'show ip bgp <prefixo>', 'show route <prefixo> extensive', 'display bgp routing-table <prefixo>', '', '', '');
  r(B, '11. Todas as rotas BGP (resumo)', 'show ip bgp', 'show route protocol bgp table inet.0 terse', 'display bgp routing-table', '', '/ip route print where bgp', '');
  r(B, '12. Filtrar por AS de origem ou trânsito', 'show ip bgp regexp _<as>_', 'show route aspath-regex ".* <as> .*"', 'display bgp routing-table regular-expression <as>', '', '', '');
  r(B, '13. Filtrar por comunidade', 'show ip bgp community <comunidade>', 'show route community <comunidade>', 'display bgp routing-table community <comunidade>', '', '', '');
  r(B, '14. Grupos e peers por grupo', '', 'show bgp group', 'display bgp peer group', '', '', '');
  r(B, '15. Contagem de rotas por tabela e protocolo', 'show ip route summary', 'show route summary', 'display ip routing-table statistics', '', '', '');
  r(B, '16. Política de importação/exportação aplicada', 'show route-map <nome>', 'show policy <nome>', 'display route-policy <nome>', '', '', '');
  r(B, '17. Testar uma política contra um prefixo', '', 'test policy <politica> <prefixo>', '', '', '', '');
  r(B, '18. BFD (queda rápida de sessão)', 'show bfd neighbors', 'show bfd session', 'display bfd session all', '', '', '');
  r(B, '19. Rotas suprimidas por damping (flap)', 'show ip bgp dampening dampened-paths', 'show route damping suppressed', '', '', '', '');
  r(B, '20. Reaplicar política sem derrubar a sessão (entrada)', 'clear ip bgp <ip> soft in', 'clear bgp neighbor <ip> soft-inbound', 'refresh bgp <ip> import', '', '', '');
  r(B, '21. Reaplicar política sem derrubar a sessão (saída)', 'clear ip bgp <ip> soft out', 'clear bgp neighbor <ip> soft', 'refresh bgp <ip> export', '', '', '');
  r(B, '22. Reiniciar a sessão (derruba o vizinho)', 'clear ip bgp <ip>', 'clear bgp neighbor <ip>', 'reset bgp <ip>', '', '/routing bgp session reset <nome-da-sessao>', '');
  r(B, '23. Debug/trace em arquivo (avançado, desligue depois)', 'debug ip bgp <ip> events\n(desligar: undebug all)', 'set protocols bgp traceoptions file bgp-trace size 10m files 3\nset protocols bgp traceoptions flag open detail\nset protocols bgp traceoptions flag update detail\nset protocols bgp traceoptions flag keepalive\ncommit\n(ver: show log bgp-trace)\n(desligar: delete protocols bgp traceoptions + commit)', 'debugging bgp event\n(desligar: undo debugging all)', '', '', '');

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

  const data = { vendors: V, rows, cats: [...new Set(rows.map((x) => x.cat))] };
  if (typeof module !== 'undefined' && module.exports) module.exports = data; else root.CMD_GUIDE = data;
})(typeof window !== 'undefined' ? window : globalThis);
