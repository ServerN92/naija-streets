# NaijaStreets (UE 5.9) - step 1: phone project settings. Run via PythonScriptingTools.execute_python.
import unreal, json
T = 'ConfigSettingsToolset.ConfigSettingsToolset.'
def rv(x): return x['returnValue'] if isinstance(x, dict) else x
android = {'packageName': 'com.niz.naijastreets', 'applicationDisplayName': 'Naija Streets', 'versionDisplayName': '0.1',
           'bPackageDataInsideApk': True, 'bUseDisplayCutout': True, 'bMultiTargetFormat_DXT': False,
           'orientation': 'SensorLandscape', 'bBuildForArm64': True, 'bBuildForX8664': False,
           'bSupportsVulkan': True, 'bBuildForES31': True}          # min SDK 26, target 36 (template defaults)
sdk = {'sDKPath': {'path': 'C:/Users/user/AppData/Local/Android/Sdk'},
       'javaPath': {'path': 'C:/Program Files/Android/Android Studio/jbr'}}
render = {'mobileShadingPath': 'Forward', 'mobileAntiAliasing': 'MSAA'}  # faster + sharper on mid-range phones
r = {}
r['android'] = rv(await call_tool(T+'SetSectionProperties', containerName='Project', categoryName='Platforms', sectionName='Android', propertiesJson=json.dumps(android)))
r['sdk'] = rv(await call_tool(T+'SetSectionProperties', containerName='Project', categoryName='Platforms', sectionName='AndroidSDK', propertiesJson=json.dumps(sdk)))
r['render'] = rv(await call_tool(T+'SetSectionProperties', containerName='Project', categoryName='Engine', sectionName='Rendering', propertiesJson=json.dumps(render)))
await call_tool(T+'SetSupportedPlatforms', platforms=['Android', 'Windows'])
r
