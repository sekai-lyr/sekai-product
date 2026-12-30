(() => {
    'use strict';
    window.SekaiStages = [
        { id: 'disc', name: '唱片舞台', detail: '唱片读点·平滑接行' },
        { id: 'lyrics', engine: 'drift', name: '花信风', detail: '风中斜轴·错行续读', palette: '190f28 71324c fff1cd ff829d' },
        { id: 'folia-classic', engine: 'matrix', name: '站台跳字', detail: '车次翻字·沿轨进站', palette: '040e19 093544 afffec 41dfd4' },
        { id: 'folia', engine: 'bloom', name: '月湾弦歌', detail: '月下弧排·逐字涨落', palette: '150b29 462558 fff0cf f597fd' },
        { id: 'folia-sonnet', engine: 'sonnet', name: '青山长卷', detail: '远山横移·竖卷续读', palette: '1c1420 62363c ffe1a2 f39d63' },
        { id: 'folia-tempera', engine: 'tempera', name: '晴窗双笺', detail: '窗格分行·左右揭字', palette: '181142 47255b ffbd99 7ca6ff' },
        { id: 'folia-lumiere', engine: 'lumiere', name: '玻璃长廊', detail: '沿廊透视·双侧递进', palette: '041229 164569 acfff1 51dec4' },
        { id: 'folia-luminous', engine: 'classic', name: '雨巷错步', detail: '街角分句·对向交错', palette: '0b0b28 2f2468 ffdbea f584bf' },
        { id: 'folia-cadenza', engine: 'cadenza', name: '红幕独白', detail: '近景重词·两侧退场', palette: '210b15 722636 ffd99e ff637c' },
        { id: 'folia-partita', engine: 'partita', name: '山脊晨光', detail: '沿坡错落·双行接力', palette: '192434 8a504c fff5bd ffb598' },
        { id: 'folia-fume', engine: 'fume', name: '庭院竖简', detail: '竖栏游移·主句分列', palette: '0d1d22 1b4247 c4ffea 91b9a4' },
        { id: 'folia-tilt', engine: 'tilt', name: '花田斜阳', detail: '斜行展开·尾句落平', palette: '220c23 723a58 fff2cc ff9a71' },
        { id: 'folia-claddagh', engine: 'claddagh', name: '云上滑翔', detail: '高低接句·斜向滑入', palette: '081034 28256b c1eaff b58dff' },
        { id: 'folia-monet', engine: 'monet', name: '麦田起伏', detail: '逐字随风·麦浪递进', palette: '12362f 396558 ffe29a 8fdeba' },
        { id: 'folia-pendolo', engine: 'pendolo', name: '穹顶回旋', detail: '弧列轮转·主句停靠', palette: '101323 342744 ffe2a3 ee9c76' },
        { id: 'folia-cappella', engine: 'cappella', name: '湖畔回声', detail: '隔行错位·水岸应答', palette: '180e23 47245c fffff5 f686e2' },
        { id: 'folia-diorama', engine: 'diorama', name: '蓝瓷隧道', detail: '沿隧推近·越肩出画', palette: '061d26 145960 cbffdc 6ae7ff' },
        { id: 'folia-still', engine: 'still', name: '雾海留白', detail: '疏排停读·静字微浪', palette: '182136 344963 fff0cd aec7df' },
        { id: 'derived-stars', engine: 'stars', name: '银河巡弋', detail: '星弧排字·邻句绕行', palette: '080e2d 1e3262 e8efff 90c3ff' },
        { id: 'derived-fold', engine: 'fold', name: '竹径对开', detail: '左右竖排·逐列揭开', palette: '291529 753e43 fde8c0 f9ad85' },
        { id: 'derived-sea', engine: 'sea', name: '朝潮倒影', detail: '向阳错行·水下回声', palette: '031528 105170 e2fbff 68e2fa' },
        { id: 'derived-dialogue', engine: 'dialogue', name: '湖岸对话', detail: '双岸竖读·左右换声', palette: '0b192d 5f3563 fff1e5 ffbeaf' },
        { id: 'derived-gather', engine: 'gather', name: '天台汇合', detail: '分散落词·聚成一行', palette: '140e24 412654 ffe6b5 f295d4' },
        { id: 'derived-press', ink: [1, -24, 1], engine: 'press', name: '活版滚筒', detail: '3D · 纸张套印', flat: true },
        { id: 'derived-eclipse', ink: [1.1575, -27, 1], engine: 'eclipse', name: '日冕掠影', detail: '3D · 日食与卫星', flat: true, palette: '15132b fff2d2 ff7956' },
        { id: 'derived-loom', ink: [1.1575, -6, 1], engine: 'loom', name: '织梭经纬', detail: '3D · 经纬交织', flat: true, palette: '143932 ffe6bb ef8867' },
        { id: 'derived-piano', ink: [1.18, 1.5, 1], engine: 'piano', name: '夜曲琴键', detail: '3D · 黑白键起伏', flat: true, palette: 'ece5d6 191a29 bc372d' },
        { id: 'derived-telegram', ink: [1.135, -6, 1], engine: 'telegram', name: '暮山电报', detail: '3D · 电线越过山谷', flat: true, palette: '101c25 c6ffd7 58edbe' },
        { id: 'derived-petal', ink: [1.2025, 0, 1], engine: 'petal', name: '双生花', detail: '3D · 花瓣开合', flat: true, palette: '421838 ffe9df ff92ad' },
        { id: 'derived-ribbon', ink: [1.1462, -10.5, 1], engine: 'ribbon', name: '镭射织带', detail: '3D · 三色曲面', flat: true, palette: '192064 fff6ea 68d9fc' },
        { id: 'derived-split', ink: [1.135, -6, 1], engine: 'split', name: '交错双环', detail: '3D · 双色连环', flat: true, palette: 'f3ecdc 1e1734 e64046' },
        { id: 'derived-orbit', ink: [1.1462, -9, 1], engine: 'orbit', name: '土星薄暮', detail: '3D · 行星与卫星', flat: true, palette: '0a1934 fdf5df eab866' },
        { id: 'derived-cutout', ink: [1.2025, 1.5, 1], engine: 'cutout', name: '山景相纸', detail: '3D · 三联相片', flat: true, palette: 'f3d89f 222339 d45737' },
        { id: 'derived-vinyl', ink: [1.1462, -9, 1], engine: 'vinyl', name: '黑胶唱机', detail: '3D · 唱针落盘', flat: true, palette: '251830 f8dfaa e77e87' },
        { id: 'derived-ticker', ink: [1.135, 27, 1], engine: 'ticker', name: '车站点阵', detail: '3D · 翻滚光标', flat: true, palette: 'f4d43f 151515 d6351d' },
        { id: 'derived-rain', ink: [1.1575, -16.5, 1], engine: 'rain', name: '海窗听雨', detail: '3D · 窗棂与花枝', flat: true, palette: '0b263a d9f6ff 73cdec' },
        { id: 'derived-prism', ink: [1.1462, -9, 1], engine: 'prism', name: '雨后虹光', detail: '3D · 水面与棱镜', flat: true, palette: '101028 fbf5ff af91ff' },
        { id: 'derived-seal', ink: [1.1687, 0, 1], engine: 'seal', name: '楚河棋局', detail: '3D · 河界与九宫', flat: true, palette: 'eee5cf 332622 a32d23' },
        { id: 'derived-pulse', ink: [1.1575, 0, 1], engine: 'pulse', name: '电子歌姬', detail: '3D · 青色全息舞台', flat: true, palette: '160f22 f9eafc ff4986' },
        { id: 'derived-fans', ink: [1.2025, 1.5, 1], engine: 'fans', name: '描金折扇', detail: '3D · 扇骨开合', flat: true, palette: '34171e fff1d0 edb960' },
        { id: 'derived-film', ink: [1.18, -7.5, 1], engine: 'film', name: '老放映机', detail: '3D · 双盘胶片', flat: true, palette: '161b21 fff3d4 f59e51' },
        { id: 'derived-bloom', ink: [1.18, -1.5, 1], engine: 'bloom', name: '书页余温', detail: '3D · 纸页与铅笔', flat: true, palette: '102f28 e9fedc bbe66d' },
        { id: 'derived-stairs', ink: [1.135, 22.5, 1], engine: 'stairs', name: '琴阶跃动', detail: '3D · 金球拾级', flat: true, palette: '26205b fff1de ffa669' },
        { id: 'derived-radar', ink: [1.2025, -12, 1], engine: 'radar', name: '海防雷达', detail: '3D · 天线与回波', flat: true, palette: '0c2425 ddffe4 56efbf' },
        { id: 'derived-tiles', ink: [1.135, -9, 1], engine: 'tiles', name: '松木围棋', detail: '3D · 黑白落子', flat: true, palette: '1835ae fff2ce 80dfff' },
        { id: 'derived-brush', ink: [1.1125, -6, 1], engine: 'brush', name: '红帆远渡', detail: '3D · 风帆过海', flat: true, palette: 'f4efdf 242a2c b63a27' },
        { id: 'derived-tide', ink: [1.135, -9, 1], engine: 'tide', name: '潮汐灯塔', detail: '3D · 海面引航', flat: true, palette: '082343 f0fcff 47cdc5' },
        { id: 'derived-comet', ink: [1.18, -1.5, 1], engine: 'comet', name: '蜡封来信', detail: '3D · 信笺与火漆', flat: true, palette: '180f31 f7f2ff c993ff' },
        { id: 'derived-iris', ink: [1.135, -4.5, 1], engine: 'iris', name: '镜头光圈', detail: '3D · 叶片聚焦', flat: true, palette: '22202a fef4db f6cd6a' },
        { id: 'derived-confetti', ink: [1.135, -3, 1], engine: 'confetti', name: '丝绒谢幕', detail: '3D · 帷幕与舞台', flat: true, palette: '611637 fff5da ffc849' }
    ];
    const selector = document.querySelector('#local-mode');
    if (selector) selector.replaceChildren(...window.SekaiStages.map(item => new Option(item.name, item.id)));
    const menu = document.querySelector('[data-stage-view-menu]');
    if (menu) {
        menu.replaceChildren();
        for (const [index, item] of window.SekaiStages.entries()) {
            const link = document.createElement('a'); link.href = '#'; link.dataset.stageViewOption = item.id;
            const name = document.createElement('strong'); name.textContent = `${String(index + 1).padStart(2, '0')} · ${item.name}`;
            const detail = document.createElement('span'); detail.textContent = item.detail;
            link.append(name, detail); menu.append(link);
        }
    }
})();
