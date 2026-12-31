"""Buildings made of several parts, outlined on the surveyed roofs.

Outlines are in scene metres (x = Easting - 499900, z = 170500 - Northing), read off the National LIDAR Programme DSM 2023
less the DTM, or, where noted, traced from OpenStreetMap and then snapped to the surveyed roof. Heights are never typed in here:
build_data.py reads them from the surface model for each part, except where `est` gives a reason.

roof: flat | hip | gable | saddle | canopy     style: a facade in js/facades.js     basis: where the outline comes from
"""

DSM = 'surveyed roof outline (National LIDAR Programme DSM 2023)'
OSM = 'OpenStreetMap block, snapped to the 2023 surface model'

PARTS = {
    'hub': (DSM, [
        dict(name='tower block', style='render_white', roof='flat', o=[[207.5, -13], [230.5, -11.5], [230.5, -4], [207.5, -5]]),
        dict(name='stair tower', style='render_blank', roof='flat', o=[[216.5, -16], [220.6, -16], [220.6, -9], [216.5, -9]]),
        dict(name='hall', style='render_low', roof='flat', o=[[168, -20], [198, -19], [198, 7.5], [170, 6.5], [170, -7], [168, -7]]),
        dict(name='north strip', style='render_low', roof='flat', o=[[168.5, -25], [209, -22.5], [209, -13.2], [198, -13.5], [198, -19], [168.5, -20]]),
        dict(name='link', style='render_low', roof='flat', o=[[198, -13.5], [207.5, -13], [207.5, -5], [198, -5]]),
        dict(name='planted deck', style='render_low', roof='flat', green=True, o=[[198, -5], [229, -4], [229.5, 9], [219, 9], [219, 11], [198, 10.5]]),
        dict(name='south strip', style='render_low', roof='flat', o=[[175, 6.8], [198, 7.5], [198, 13], [176, 12.5]]),
        dict(name='east wing', style='render_low', roof='flat', o=[[219, 9], [237, 9.5], [237.5, 16], [219, 15.5]])]),
    'boilerhouse': (DSM, [
        dict(name='boiler hall', style='boil_brick', roof='hip', o=[[-39.5, -269.5], [-29, -279.5], [-17.5, -268], [-28.5, -257]], cap=4.2),
        dict(name='stable block', style='boil_brick', roof='hip', o=[[-25.5, -251.5], [-11.5, -265], [-2.5, -256.8], [-17, -242.8]], cap=1.8),
        dict(name="Engineer's Cottage", style='boil_lodge', roof='hip', o=[[-1.5, -269.5], [5.7, -276.8], [12.8, -269.5], [5, -262.3]], stackAt=[[2.6, -268.4], [6.6, -272.4]]),
        dict(name='south link', style='boil_brick', roof='flat', o=[[-28.5, -257], [-17.5, -268], [-11.5, -265], [-25.5, -251.5]]),
        dict(name='metal-clad link', style='boil_link', roof='flat', o=[[-14.3, -267], [-7, -273], [-1.5, -269.5], [-3, -265], [-8.5, -262]]),
        dict(name='east link', style='red_plain', roof='flat', o=[[-8.5, -262], [-3, -265], [-1.5, -269.5], [5, -262.3], [-1, -257], [-2.5, -256.8]]),
        dict(name='former stables along the west side', style='boil_range', roof='gable', o=[[-44.5, -272], [-15.2, -300.5], [-12, -297.3], [-41, -269.8]], dormers=6),
        dict(name='pavilion', style='boil_pav', roof='saddle', o=[[-7, -279], [-15.2, -291.2], [-10, -295.6], [0.6, -286.4]]),
        dict(name='courtyard cover', style='boil_cover', roof='hip', open=True, o=[[-23.6, -283.4], [-18.4, -288.6], [-9.2, -279], [-14.6, -273.6]])]),
    'bourne': (DSM, [
        dict(name='north range', style='bourne', roof='flat', o=[[91, -205.5], [158.5, -205.5], [158.5, -195], [91, -195]]),
        dict(name='south range', style='bourne', roof='flat', o=[[91, -165.5], [158.5, -165.5], [158.5, -154.5], [91, -154.5]]),
        dict(name='middle, west', style='bourne', roof='flat', o=[[91, -195], [124.3, -195], [124.3, -165.5], [91, -165.5]]),
        dict(name='spine', style='bourne', roof='flat', o=[[124.3, -195], [128.3, -195], [128.3, -165.5], [124.3, -165.5]]),
        dict(name='middle, east', style='bourne', roof='flat', o=[[128.3, -195], [151.3, -195], [151.3, -165.5], [128.3, -165.5]]),
        dict(name='lecture theatres', style='concrete_blank', roof='flat', o=[[87.3, -192.8], [91, -192.8], [91, -168.3], [87.3, -168.3]]),
        dict(name='east infill', style='bourne_low', roof='flat', o=[[151.3, -195], [158.5, -195], [158.5, -165.5], [151.3, -165.5]])]),
    'bourne-annexe': (DSM, [
        dict(name='north unit', style='annexe', roof='flat', o=[[130.6, -154.5], [149.2, -154.5], [149.2, -138.6], [130.6, -138.6]]),
        dict(name='south unit', style='annexe', roof='flat', o=[[118.2, -138.6], [136, -138.6], [136, -126.6], [118.2, -126.6]]),
        dict(name='west unit', style='annexe', roof='flat', o=[[104.8, -139.4], [115.4, -139.4], [115.4, -127.2], [104.8, -127.2]]),
        dict(name='link', style='annexe', roof='flat', est='low covered link; height taken from the west unit', like='west unit', o=[[115.4, -138.6], [118.2, -138.6], [118.2, -135], [115.4, -135]])]),
    'arts': (DSM, [
        dict(name='main block', style='arts', roof='flat', o=[[-17, -149.5], [10, -137.3], [3.2, -124.3], [-2.5, -122], [-23.5, -133.5]]),
        dict(name='west wing', style='arts_low', roof='flat', o=[[-37.6, -140], [-27.2, -158.3], [-15.2, -151.6], [-17, -149.5], [-23.5, -133.5]]),
        dict(name='east wing', style='arts_low', roof='flat', o=[[7.2, -132], [18.2, -125.4], [14.5, -118.8], [3.2, -124.3]])]),
    'tolansky': (DSM, [
        dict(name='laboratories', style='tolansky', roof='flat', o=[[47.8, -239.8], [80.8, -239.4], [80.8, -208], [54.5, -208], [54.5, -214.5], [47.8, -214.5]]),
        dict(name='link to Horton', style='red_plain', roof='flat', o=[[45, -214.5], [54.5, -214.5], [54.5, -206.5], [45.8, -205.8]]),
        dict(name='link to Wilson', style='red_plain', roof='flat', o=[[74.5, -239.4], [76.5, -243], [79, -242.8], [79, -243], [84, -238], [80.8, -233.5], [80.8, -239.4]])]),
    'theatre': (DSM, [
        dict(name='Caryl Churchill Theatre', style='theatre', roof='flat', o=[[161, -478], [179.6, -478], [179.6, -455], [178, -450.5], [173, -448.6], [167, -450], [163.4, -455.5], [161, -462]]),
        dict(name='Sutherland House', style='sutherland', roof='flat', o=[[136.5, -457], [142, -462], [155, -462], [155.5, -448], [137, -446]]),
        dict(name='north wing', style='sutherland', roof='flat', o=[[143.8, -478.6], [152, -478.6], [152, -462], [143.8, -462]]),
        dict(name='north-west wing', style='sutherland', roof='flat', o=[[129.3, -478], [143.8, -477.5], [143.8, -468.8], [129.3, -469]]),
        dict(name='glazed foyer', style='boil_glass', roof='flat', o=[[155.2, -462], [161, -462], [163.4, -455.5], [155.4, -456.5]])]),
    'B14': (DSM, [
        dict(name="Wetton's Annexe", style='wett_annexe', roof='flat', o=[[-341.3, -164.5], [-314.3, -180.3], [-305.6, -165], [-333.6, -148.8]]),
        dict(name="Wetton's Terrace", style='wett_terrace', roof='gable', gables=4, o=[[-332.5, -132.5], [-303, -150.5], [-296.8, -141.5], [-327, -121.5]]),
        dict(name='west wing', style='wett_terrace', roof='hip', o=[[-337.5, -128], [-332.5, -132.5], [-327, -121.5], [-333.5, -119.5]])]),
    'B41': (OSM, [
        dict(name='block 1', style='penrose', roof='hip', o=[[-476.1, -151.0], [-455.0, -164.8], [-450.6, -159.1], [-473.3, -145.5]]),
        dict(name='block 2', style='penrose', roof='hip', o=[[-481.1, -140.8], [-474.5, -142.6], [-463.2, -123.3], [-470.5, -121.4]]),
        dict(name='block 3', style='penrose', roof='hip', o=[[-462.3, -125.7], [-435.0, -142.6], [-428.3, -137.3], [-458.3, -119.1]]),
        dict(name='block 4', style='penrose', roof='hip', o=[[-462.8, -110.3], [-454.8, -114.7], [-449.1, -103.3], [-457.2, -98.8]]),
        dict(name='block 5', style='penrose', roof='hip', o=[[-448.8, -100.4], [-425.3, -113.3], [-420.7, -107.1], [-445.0, -93.1]]),
        dict(name='block 6', style='penrose', roof='hip', o=[[-451.0, -88.0], [-444.8, -91.8], [-433.7, -75.1], [-441.2, -69.6]]),
        dict(name='block 7', style='penrose', roof='hip', o=[[-434.6, -73.2], [-411.0, -89.2], [-404.4, -85.2], [-428.0, -68.4]]),
        dict(name='block 8', style='highfield', roof='hip', o=[[-438.0, -62.3], [-425.8, -67.3], [-414.4, -44.6], [-425.6, -39.6]])]),
    'B39': (OSM, [
        dict(name='house 1', style='court', roof='hip', o=[[-519.4, -169.5], [-510.5, -170.2], [-510.7, -158.7], [-518.3, -158.0]]),
        dict(name='house 2', style='court', roof='hip', o=[[-513.5, -153.2], [-505.3, -154.2], [-504.9, -143.4], [-513.2, -142.7]])]),
    'computer-centre': (DSM, [
        dict(name='low wing', style='compc', roof='flat', o=[[-102, -176], [-79, -198], [-70, -190], [-93, -167.5]]),
        dict(name='main wing', style='compc', roof='flat', o=[[-92.5, -168.3], [-71, -180.5], [-64.5, -172.5], [-78, -160], [-86, -155.5], [-91, -161]]),
        dict(name='entrance tower', style='compc_tower', roof='hip', glass=True, o=[[-80.8, -178.4], [-79.9, -182], [-77.2, -182.6], [-75.7, -180.3], [-76.6, -177.4]])]),
    'george-eliot-main': (DSM, [
        dict(name='west range', style='ge_centre', roof='hip', o=[[-190.3, -238], [-176, -238], [-175.2, -221], [-189.6, -221]]),
        dict(name='middle range', style='ge_centre', roof='gable', o=[[-177, -230.5], [-166, -219.5], [-173, -211.5], [-184, -222.5]]),
        dict(name='Block E', style='ge', unit='E', roof='mansard', o=[[-171.8, -211.8], [-165.5, -220], [-156.5, -210.5], [-163.5, -202.8]]),
        dict(name='north-west range', style='ge_centre', roof='flat', o=[[-191, -245], [-186.3, -245], [-186.3, -238], [-191, -238]])]),
    'moore-annexe': (DSM, [
        dict(name='north range', style='red_villa', roof='gable', o=[[-76.6, -239.2], [-57, -258.2], [-51, -252.6], [-70.4, -233.4]]),
        dict(name='west range', style='red_villa', roof='gable', o=[[-77.8, -218.8], [-63.4, -233.2], [-56, -228], [-70.4, -214.8]]),
        dict(name='middle range', style='red_villa', roof='gable', o=[[-60.2, -231.6], [-49.4, -242.6], [-44.6, -238.4], [-55.4, -227.6]]),
        dict(name='east pavilion', style='red_villa', roof='hip', o=[[-46.4, -232.4], [-41.4, -238], [-34.6, -230.2], [-40.4, -224]]),
        dict(name='north link', style='red_plain', roof='flat', o=[[-49.4, -242.6], [-53.4, -248.2], [-57.4, -245], [-54, -238]]),
        dict(name='east link', style='red_plain', roof='flat', o=[[-49.4, -233.4], [-44.6, -238.4], [-41.4, -238], [-46.4, -232.4]])]),
    'williams': (DSM, [
        dict(name='north-west range', style='williams', roof='gable', o=[[-119, -201.5], [-95, -223], [-87.5, -215], [-111.5, -194]]),
        dict(name='south-east range', style='williams', roof='gable', o=[[-111.5, -194], [-87.5, -215], [-80.5, -206.5], [-104, -186]]),
        dict(name='porch', style='red_plain', roof='flat', o=[[-87.8, -215.4], [-83, -222.3], [-80.3, -219], [-84.6, -211.6]])]),
    'packhorse': (DSM, [
        dict(name='front range', style='packhorse', roof='gable', dormers=4, stacks=True, o=[[29.3, -367.3], [48.8, -370], [49.8, -363], [30.3, -360.3]]),
        dict(name='rear wing', style='packhorse', roof='hip', o=[[40, -373.8], [48.3, -373.2], [48.8, -370], [39.7, -368.7]]),
        dict(name='rear extension', style='render_low', roof='flat', o=[[28.3, -371.8], [40, -373.4], [39.7, -368.7], [29.3, -367.3]])]),
    'B35': (DSM, [
        dict(name='Woodlands', style='woodlands', roof='gable', stacks=True, gables=2, o=[[-225.5, -191], [-211.5, -200.5], [-206, -191], [-219.5, -183.5]]),
        dict(name='Woodlands Cottage', style='brick_cottage', roof='gable', o=[[-209.5, -212], [-198.5, -212], [-198.2, -207], [-209.2, -206.5]])]),
    'B57': (DSM, [
        dict(name='store', style='depot', roof='flat', o=[[352, -69], [374.5, -69], [374.5, -28], [352.6, -27.6]]),
        dict(name='core', style='depot', roof='flat', o=[[374.5, -59], [382, -59], [382, -45], [374.5, -45]]),
        dict(name='east wing', style='depot', roof='flat', o=[[382, -65.8], [386.6, -65.8], [386.6, -53], [382, -53]])]),
    'derbyshire': (DSM, [
        dict(name='Electron Microscopy Unit', style='emu', roof='flat', o=[[150, -93.5], [167, -93.5], [167, -84], [150, -84]]),
        dict(name='south block', style='brick_low', roof='flat', o=[[149.5, -80.5], [168.5, -80.5], [169.8, -72.5], [149.5, -73.5]]),
        dict(name='glazed link', style='glass_link', roof='flat', o=[[167, -91.5], [171.5, -91.5], [170.6, -72.8], [169.8, -72.5], [168.5, -80.5], [167, -84]])]),
    'n01': (DSM, [
        dict(name='west part', style='brick_low', roof='flat', o=[[55.5, -277], [62.5, -284], [70, -276.5], [81, -276.5], [81, -262], [68.5, -262], [67.5, -265.5]]),
        dict(name='east part', style='brick_low', roof='flat', o=[[81, -278.5], [85, -280.5], [90, -278.5], [93, -270], [91, -265.5], [86, -262], [81, -262]])]),
    'chestnuts': (DSM, [
        dict(name='front range', style='chestnuts', roof='gable', o=[[-5, -382.5], [1, -386], [9, -377], [2.6, -371.6]], stackAt=[[-1.2, -381.4], [3.4, -376]], stackH=1.6),
        dict(name='side range', style='chestnuts', roof='hip', o=[[2.4, -383], [13.2, -389], [16.6, -383], [9, -377]]),
        dict(name='rear range', style='larch', roof='hip', o=[[4.2, -395.4], [9, -397.2], [13.4, -388.8], [7.2, -385.4]])]),
    'gym': (DSM, [
        dict(name='hall', style='depot', roof='flat', o=[[361, 125], [371.5, 127.6], [366, 148], [355, 145.2]]),
        dict(name='low side', style='brick_low', roof='flat', o=[[371.5, 127.6], [377, 131], [371.6, 147.4], [366.3, 147]])]),
    'sports-2': (DSM, [
        dict(name='hall', style='depot', roof='flat', o=[[386, 74.5], [399.5, 78.5], [392.5, 91], [381, 88]]),
        dict(name='store', style='depot', roof='flat', o=[[378.5, 91.8], [390, 94.3], [388, 99.6], [377, 97]])]),
    'greenhouses': (DSM, [
        dict(name='north range', style='depot', roof='flat', o=[[44, -444.6], [63.8, -444.6], [63.8, -439], [44, -439]]),
        dict(name='glazed bay 1', style='greenhouse', roof='gable', glass=True, o=[[45, -439], [48.05, -439], [48.05, -426.5], [45, -426.5]]),
        dict(name='glazed bay 2', style='greenhouse', roof='gable', glass=True, o=[[48.05, -439], [51.1, -439], [51.1, -426.5], [48.05, -426.5]]),
        dict(name='glazed bay 3', style='greenhouse', roof='gable', glass=True, o=[[51.1, -439], [54.2, -439], [54.2, -426.5], [51.1, -426.5]]),
        dict(name='glazed bay 4', style='greenhouse', roof='gable', glass=True, o=[[56.2, -439], [59.9, -439], [59.9, -426.5], [56.2, -426.5]]),
        dict(name='glazed bay 5', style='greenhouse', roof='gable', glass=True, o=[[59.9, -439], [63.6, -439], [63.6, -426.5], [59.9, -426.5]]),
        ]),
    'arts-annexe': (DSM, [dict(name='annexe', style='brick_low', roof='flat', mat='pale', o=[[-43.5, -147], [-36, -160.5], [-31, -157.5], [-39, -144]])]),
    # Phase 5B: the four small buildings between the Munro Fox Laboratory and Queen's Building. The campus map draws four, the 2023 survey and an aerial photograph show the same four.
    # Until Phase 5B 'service-2' stood at the edge of the road, about 18 m north-west of the real building, which was drawn a second time as 'service-4'; the long store beside it was missing.
    'service-4': (DSM, [dict(name='long store', style='brick_low', roof='gable', roofmat='pale', o=[[178.8, -227.5], [183.7, -232.6], [197, -219.9], [197, -211.3], [196.5, -210.8]])]),   # Phase 5F: ends at x = 197, 2 m short of Queen's Building; it was drawn 4 m too long and ran through that wall
    'service-2': (DSM, [dict(name='single-slope building', style='brick_low', roof='mono', mat='brown', rooflight=[0.2, 0.62, 0.72, 0.84], o=[[163.4, -243.6], [173.4, -234.4], [181.4, -242.2], [170.6, -251]])]),
    'estates': (DSM, [
        dict(name='workshops', style='depot', roof='flat', mat='white', o=[[219, -412], [251.2, -425], [257.6, -412.4], [225.8, -399.6]]),
        dict(name='yard store', style='depot', roof='flat', mat='white', o=[[212.4, -407], [218, -408.4], [221.4, -397.4], [216.4, -396]])]),
}
# single-part buildings whose map outline is replaced by a surveyed or OpenStreetMap one
OUTLINES = {
    'B56': ('surveyed roof outline (National LIDAR Programme DSM 2023)', [[-408.0, -57.5], [-381.0, -72.3], [-376.3, -63.5], [-402.5, -48.6]]),   # Phase 5G: the snapped map block reached 4 m past the end of the roof
    'international': (DSM, [[12, -318], [36, -329.6], [62, -338.8], [76, -338.8], [82.3, -326], [73, -321.2], [69.8, -327.2], [58, -327.6], [41, -322], [23, -311.8], [45.5, -291.8], [41, -281.2], [12, -302.5], [6.8, -310.5]]),
    'B37': (OSM, [[-496.7, -173.5], [-481.7, -179.7], [-479.8, -174.3], [-494.8, -167.9]]),
    'B40': (OSM, [[-433.0, -166.2], [-419.2, -173.7], [-415.9, -167.2], [-430.3, -159.6]]),
    'B42': (OSM, [[-410.2, -145.0], [-403.6, -148.9], [-396.7, -136.3], [-403.7, -132.4]]),
    'B43': (DSM, [[-367, -147], [-360.5, -150], [-350, -133], [-356, -128.5]]),
    'B46': (OSM, [[-413.2, -114.7], [-388.2, -124.1], [-386.1, -118.2], [-410.3, -108.8]]),
    'B47': (OSM, [[-379.2, -94.7], [-369.3, -101.3], [-356.2, -76.7], [-366.1, -71.8]]),
    'butler': (DSM, [[208.5, -56], [258, -62], [257, -79.5], [268, -80.5], [269.5, -61], [300, -58.5], [298.5, -47], [262, -49], [250, -48.5], [212, -43.5], [208, -45]]),
    'tuke': (DSM, [[230, -29.7], [269.5, -29.7], [281.5, -23.8], [301, -25.8], [301, -13.5], [289.5, -11], [288.5, 5.5], [276.5, 4], [276, -10], [265.5, -17], [230, -17]]),
    'hub-south': (DSM, [[151, 17], [176, 17], [176, 32], [174.5, 41.5], [153, 41.5], [152.5, 32], [151, 32]]),
    'hub-east': (DSM, [[176.4, 21], [189, 21], [188.5, 39.5], [176.4, 39.5]]),
    # Phase 5F: both were still outlines traced from the drawn campus map, up to 6 m off and out of square. The mapped doors, (199.7, -207.4), (231.8, -183.5) and (181.4, -178.1), now lie in their walls
    'queens': (DSM, [[199, -228.2], [241.6, -228.2], [241.6, -199.6], [266, -199.6], [266, -183], [215.3, -183], [215.3, -161.6], [199, -161.6]], [[[209.7, -211.3], [231.2, -211.3], [231.2, -199.6], [209.7, -199.6]]]),
    'wolfson': (DSM, [[167, -209.7], [181.2, -209.7], [181.2, -149.4], [166, -149.4], [166, -206], [167, -206]]),
    'john-bowyer': (DSM, [[194, -149], [213.5, -149], [213.5, -143], [225.5, -143], [225.5, -134], [194, -134]]),
    'B28': (DSM, [[-49.5, 126.5], [-29, 118.8], [-24.8, 126.8], [-45, 135.3]]),
    'lamarr': (DSM, [[12.5, -137], [17, -144], [29.3, -136], [24.5, -128.5]]),
    'munro-fox-lab': (DSM, [[127.5, -234.5], [133.5, -235], [133.5, -228], [147, -228], [147, -206.5], [127.5, -206.5]]),
    'munro-fox': (DSM, [[103, -220.5], [115.5, -220.5], [115.5, -207], [109, -207], [109, -210.5], [103, -210.5]]),
    'wilson': (DSM, [[79, -261], [101, -261], [101.5, -238], [84, -238], [79, -243]]),
    'union': (DSM, [[81, -308], [86.5, -312], [93, -313.2], [100, -313.4], [107, -313], [114, -312], [122.5, -306], [118, -299], [118, -289], [121, -289], [121, -281], [100, -281], [100, -289], [89.5, -289.5]]),
    'sports-3': (DSM, [[374, 106], [385, 110], [381, 121], [370.5, 117.5]]),
    'futures': (DSM, [[141, -373], [159, -384], [167.5, -371], [149, -361]]),
    'service-7': (DSM, [[260, -93], [273.5, -93], [273.5, -84.5], [264, -85], [260, -87]]),
    'B59': (DSM, [[389.5, -30.5], [398, -30.5], [398, -24.5], [389.5, -24.5]]),
    'runnymede-4': (DSM, [[310, -15], [322, -12], [309, 31.5], [297, 28]]),
    'B38': (DSM, [[-479.5, -175], [-468.5, -179.5], [-465.5, -174.5], [-476.5, -171]]),
    'B36': (DSM, [[-481.5, -188], [-476, -192], [-474.5, -187], [-479, -184.5]]),
    'B33': (DSM, [[-392.5, -216], [-377, -229], [-369, -219.5], [-378.5, -213], [-372, -203], [-380, -197.5]]),
    'williamson': (DSM, [[190.2, -95], [203.6, -95.3], [206, -60], [192.3, -58.5]]),
    'harvest-3': (DSM, [[-216.5, -243.4], [-218.1, -254.4], [-206.5, -255.7], [-205, -245]]),
    'service-3': (DSM, [[143, -238.5], [149, -244.5], [157, -236], [156, -231], [159.5, -232.8], [167.5, -225], [162, -220.5]]),
    'service-1': (DSM, [[-55.5, -402], [-45.5, -404.5], [-42.5, -391.5], [-52.5, -389]]),
    'community-garden': (DSM, [[112, -408], [116.5, -411], [126, -401.5], [121, -398]]),
    'omnidrome': ('centre and direction from the campus map; size as published by Royal Holloway (25 m x 35 m)', [[236.2, -375.7], [268.5, -389.2], [278.2, -366.1], [245.9, -352.6]]),
}

# What each building's look rests on (Phase 3C register; EVIDENCE_REGISTER.md is generated from this).
#   photographs = seen in ground-level photographs; aerial = colour and roof form from the September 2025 aerial view or a published
#   description, details estimated. Anything not listed keeps a plain facade and is recorded as `estimated`.
AA = 'AccessAble guide: '
C26 = 'Wikimedia Commons, September 2026 series'
AIR = 'Commons aerial photograph, September 2025'
EVIDENCE = {
    'B25': ('photographs', 'Commons and Geograph (PHASE3C_REPORT.md, section 5); Historic England 1028946', '58 sash windows per floor on each long front against the listing\'s 65; the parts not photographed are mirrored'),
    'international': ('photographs', AA + 'International Building', 'sides not photographed repeat the photographed one'), 'sports': ('photographs', AA + 'Sports Centre', 'window positions'),
    'union': ('photographs', AA + "Students' Union", 'rear elevation'), 'hub': ('photographs', AA + 'The Hub; Geograph 2609708', 'low rear wings'), 'bourne': ('photographs', AA + 'Bourne Laboratory', 'inner courts'),
    'bourne-annexe': ('photographs', AA + 'Bourne Annexe', 'windows on the far units'), 'arts': ('photographs', C26 + ' (Arts Building)', 'rear elevation and wings'), 'tolansky': ('photographs', AA + 'Tolansky Laboratory', 'links'),
    'wilson': ('photographs', AA + 'Wilson Laboratory', 'rear elevation'), 'computer-centre': ('photographs', C26 + ' (Computer Centre)', 'low wing'), 'packhorse': ('photographs', 'Geograph 8204276', 'rear wing'),
    'B28': ('photographs', C26 + '; ' + AA + 'Jane Holloway Hall', None), 'B14': ('photographs', AA + "Wetton's Terrace; Wetton's Annexe", 'number of gables'),
    'butler': ('photographs', AA + 'Butler', 'north side and north wing not photographed: left as plain render'), 'tuke': ('photographs', AA + 'Tuke', 'east side not photographed: left as plain render'),
    'williamson': ('photographs', AA + 'Williamson', 'north and east sides not photographed: left as plain render'),
    'john-bowyer': ('photographs', AA + 'John Bowyer Building', 'window spacing'), 'omnidrome': ('photographs', 'photographs of car park 4 in ' + AA + "Munro Fox Laboratory; architect's view (Royal Holloway news); estate plan (insulated panels on a steel frame)", 'the height, which is the published 10 m and not surveyed, because the building is newer than the 2023 survey'),
    'munro-fox': ('photographs', AA + 'Munro Fox Lecture Room', 'outer sides'), 'munro-fox-lab': ('photographs', AA + 'Munro Fox Laboratory; Munro Fox Seminar Room', 'window spacing'),
    'derbyshire': ('photographs', AA + 'Electron Microscopy Unit; August 2025 campus map', 'only the northern block (Electron Microscopy Unit) is photographed; which block is which is read off the map'),
    'B35': ('photographs', AA + 'Woodlands', 'the cottage beside it is an estimate'), 'theatre': ('photographs', AA + 'Caryl Churchill Theatre; Katharine Worth Building', 'wings behind Sutherland House'),
    'moore-annexe': ('photographs', AA + 'Moore Annex; ' + AIR, 'rear ranges'), 'williams': ('photographs', AA + 'Williams Building', None),
    'B41': ('photographs', AA + 'Penrose Court; Highfield Court', 'which photographed block is which; block 8 follows Highfield Court'), 'B46': ('photographs', AA + 'Penrose Court', 'matched to the photograph by its height'),
    'B47': ('photographs', AA + 'Highfield Court (block 3)', None), 'B56': ('photographs', AA + 'Highfield Court', 'block number'),
    'george-eliot-main': ('photographs', AA + 'George Eliot Houses E and F', 'the reception front'),
    'boilerhouse': ('photographs', 'Light Bureau; Architecture Today, "Steaming Ahead" (photographs and sectional view); Cartwright Pickard; Royal Holloway news (Engineer\'s Cottage); ' + AIR, 'walls facing away from the courtyard; the white courtyard cover is in the 2023 survey and the 2025 aerial view, but its design is not known'),
    'chestnuts': ('photographs', 'CSK Architects, Chestnuts project page (before and after); Royal Holloway estate plan and news', 'outline of the infill extensions finished in 2023, which are newer than the survey and left out; east side'),
    'greenhouses': ('aerial', 'Royal Holloway estate plan (existing glasshouses: single storey, multi-pitched, toughened glass); distant view in a CSK Architects photograph', 'pattern of the glazing; walls of the north range'),
    'estates': ('aerial', AIR + ' (white ribbed roofs, identified by projecting the surveyed outline into the photograph)', 'walls, doors and windows'),
    'arts-annexe': ('aerial', AIR + ' (flat pale roof with ribs)', 'walls and windows'),
    'service-2': ('aerial', 'single-slope roof, brown tiles and a long rooflight: 2023 survey, ' + AIR + ' and Esri World Imagery (viewed 30 December 2026); fourth building on the June 2026 campus map', 'use; walls, windows and door, which no photograph shows'),
    'service-4': ('aerial', 'ridged roof, pale and grey sheets: 2023 survey and Esri World Imagery (viewed 30 December 2026); drawn on the June 2026 campus map', 'use; walls, windows and doors, which no photograph shows'),
    'B43': ('aerial', AIR + ' (long brown tiled roof, buff walls)', 'windows; and the name: OpenStreetMap puts Highfield Cottage on a small building about 30 m to the south-west'),
    'hub-south': ('aerial', AIR + '; named Medicine on the August 2025 map and OpenStreetMap', 'windows'), 'hub-east': ('aerial', AIR, 'windows'), 'B33': ('aerial', AIR, 'walls and windows'), 'B37': ('aerial', AIR, 'walls and windows'), 'B39': ('aerial', AIR, 'walls and windows'),
    'B40': ('aerial', AIR + '; same group as Penrose Court', 'walls and windows'), 'B42': ('aerial', AIR + '; same group as Penrose Court', 'walls and windows'),
}
EVIDENCE.update({
    'service-5': ('estimated', None, 'what this is: the 2023 survey shows a flat roof at 55.0 m, 2.0 m above the yard; OpenStreetMap has a building here with no name or use'), 'service-6': ('estimated', None, 'what this is: the 2023 survey shows a flat roof at 55.0 m with a low rim, cut into the slope (2.2 m above the ground to the east, 0.9 m to the west); OpenStreetMap has a building here with no name or use'),
    'B26': ('estimated', None, "that this is a building: it is a statue base in a Founder's court, so it is not drawn as one"), 'B27': ('estimated', None, "that this is a building: it is a statue base in a Founder's court, so it is not drawn as one"),})
EVIDENCE.update({k: ('photographs', C26, 'sides not photographed repeat the others') for k in ('mccrea', 'queens', 'wolfson', 'bedford', 'moore', 'windsor', 'horton', 'shilling', 'B64', 'B66')})
EVIDENCE['davison'] = ('photographs', 'Geograph 7408825; Commons "Royal Holloway Library"; Associated Architects; Proteus', 'lower wing')
EVIDENCE.update({'reid-%d' % i: ('photographs', AA + 'Reid', 'which block is photographed') for i in (1, 2, 3)})
EVIDENCE.update({'runnymede-%d' % i: ('photographs', AA + ('Runnymede 1' if i in (4, 5, 6, 7) else 'Runnymede 2'), 'glazed and red-panelled entrance bays are left out: their positions are not known') for i in range(1, 9)})
# George Eliot block letters from OpenStreetMap (28 December 2026); finishes from the photographs of each block's own door
UNIT = {'harvest-1': 'A', 'harvest-2': 'B', 'harvest-3': 'C', 'george-eliot-15': 'F', 'george-eliot-12': 'G', 'george-eliot-10': 'H', 'george-eliot-7': 'J', 'george-eliot-2': 'K', 'george-eliot-6': 'L', 'george-eliot-9': 'M', 'george-eliot-13': 'N',
        'george-eliot-14': 'P', 'george-eliot-11': 'Q', 'george-eliot-3': 'R', 'george-eliot-5': 'S', 'george-eliot-8': 'T', 'george-eliot-4': 'U', 'george-eliot-1': 'V'}
_g = {'A': 'A to C', 'B': 'A to C', 'C': 'A to C', 'F': 'E and F'}
for _k, _u in UNIT.items():
    EVIDENCE[_k] = ('aerial', 'architect\'s description (Stride Treglown); block letter from OpenStreetMap', 'the finish of this block, so it is shown in a neutral colour') if _u in 'AHQRS' else ('photographs', AA + 'George Eliot Houses ' + _g.get(_u, 'G to M' if _u < 'N' else 'N to V'), 'which end is red and which is buff brick' if _u in 'GV' else None)
NAMES = {'boilerhouse-2': 'Boilerhouse pavilion', 'hub-south': 'Medicine building', 'service-3': 'Geochronology', 'derbyshire': 'Derbyshire Building and Electron Microscopy Unit', 'B35': 'Woodlands', 'B35-2': 'Woodlands Cottage', 'theatre': 'Caryl Churchill Theatre and Katharine Worth Building (Sutherland House)',
         'B41': 'Penrose Court', 'B41-7': 'Highfield Court', 'B47': 'Highfield Court', 'B56': 'Highfield Court', 'george-eliot-main': 'George Eliot Centre and Block E', 'harvest-1': 'George Eliot halls', 'harvest-2': 'George Eliot halls', 'harvest-3': 'George Eliot halls', 'B14': "Wetton's Annexe", 'B14-2': "Wetton's Terrace"}
NAME_SOURCE = {k: 'OpenStreetMap (28 December 2026)' for k in ('service-3', 'B35-2', 'B41', 'B41-7', 'B47', 'B56', 'harvest-1', 'harvest-2', 'harvest-3')}
NAME_SOURCE.update({'hub-south': 'August 2025 campus map and OpenStreetMap', 'derbyshire': 'August 2025 campus map'})
# facade style of the buildings drawn as one block
STYLE = {'international': 'intl', 'union': 'su', 'wilson': 'wilson', 'hub-south': 'render_grey', 'hub-east': 'render_low', 'B28': 'pool', 'sports': 'sports_hall', 'gym': 'depot', 'butler': 'hall_clad', 'tuke': 'hall_clad', 'williamson': 'hall_clad',
         'B33': 'court', 'B36': 'court', 'B37': 'court', 'B38': 'court', 'B40': 'penrose', 'B42': 'penrose', 'B43': 'court', 'B46': 'penrose3', 'B47': 'highfield', 'B56': 'highfield', 'lamarr': 'brick_low', 'munro-fox': 'munro', 'munro-fox-lab': 'munro', 'john-bowyer': 'jbowyer',
         'futures': 'brick_low', 'omnidrome': 'omni', 'service-3': 'brick_low', 'service-1': 'brick_low', 'community-garden': 'brick_low', 'service-5': 'yard_wall', 'service-6': 'yard_wall'}
STYLE.update({'reid-%d' % i: 'reid' for i in (1, 2, 3)}); STYLE.update({'runnymede-%d' % i: 'runnymede' for i in range(1, 9)}); STYLE.update({k: 'ge' for k in UNIT})
HEIGHT = {'omnidrome': dict(m=10.0, basis='published by Royal Holloway: 10 m')}     # used where the 2023 survey has no roof
SURVEY_TOP = {'service-5': 2.0, 'service-6': 2.1}     # height above the middle of the ground round them; both roofs are at 55.0 m (Phase 4C)
EXTRA = {'boilerhouse': dict(chimneys=[dict(x=-24.7, z=-278.7, h=23.8, basis='surveyed'), dict(x=-16.7, z=-270.6, h=23.8, basis='position from its surveyed base and photographs; height assumed equal to the other, as they look the same height')]),
         'union': dict(canopy=dict(x=78.6, z=-291.6, w=8.5, h=4.9, ry=0.785, basis='surveyed position and height; shape from photographs'))}
