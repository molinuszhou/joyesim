@echo off
setlocal
set "APP_HOME=%~dp0.."
if not defined JAVA_HOME (
  echo JAVA_HOME must be set by Build-Release.ps1 to a JDK 17 or 21.
  exit /b 1
)
"%JAVA_HOME%\bin\java.exe" "-Dorg.gradle.appname=gradlew" -classpath "%APP_HOME%\gradle\wrapper\gradle-wrapper.jar" org.gradle.wrapper.GradleWrapperMain %*
exit /b %ERRORLEVEL%
