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
  ];
  const rows = [];
  const r = (cat, task, cisco, juniper, huawei, datacom, mikrotik) => rows.push({ cat, task, cisco, juniper, huawei, datacom, mikrotik });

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

  const data = { vendors: V, rows, cats: [...new Set(rows.map((x) => x.cat))] };
  if (typeof module !== 'undefined' && module.exports) module.exports = data; else root.CMD_GUIDE = data;
})(typeof window !== 'undefined' ? window : globalThis);
