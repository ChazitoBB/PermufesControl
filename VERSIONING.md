# Versionado de PerfumesControl

PerfumesControl usa versionado semántico a partir de **2.0.0**.

## Fuente de verdad

La versión oficial vive solo en `version.json`:

```json
{
  "version": "2.0.0",
  "versionCode": 35
}
```

Después de cambiar ese archivo, sincroniza el resto:

```bash
npm run version:sync
```

Eso actualiza `package.json`, `package-lock.json`, `src/app/version.ts` y `android/app/build.gradle`.
La interfaz lee `APP_VERSION` y muestra `Versión 2.0.0`.

## Qué número subir

- **2.0.1**: correcciones de errores y ajustes pequeños.
- **2.1.0**: nuevas funcionalidades compatibles.
- **3.0.0**: cambios mayores o incompatibles.

Cada APK distribuida también debe incrementar `versionCode`. Nunca lo reinicies ni lo bajes.

## Identidad Android

No cambies:

- `applicationId` `com.perfumescontrol.app`
- el `appId` de Capacitor
- el alias y el certificado de firma originales

La clave de lanzamiento permanece fuera del repositorio, en la carpeta local de firma. No subas keystores, contraseñas ni APK al commit.

## Comprobaciones mínimas de un lanzamiento

1. `npm run build`
2. `npm run test:unit`
3. `npx cap sync android`
4. Generar la APK `productionRelease` firmada con la clave original
5. Verificar firma, `applicationId`, `versionName` y `versionCode`
6. Commit, publicación y etiqueta `vX.Y.Z` solo si la APK release quedó validada
