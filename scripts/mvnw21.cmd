@echo off
REM ========================================
REM 本项目专用 Maven 命令（使用 GraalVM JDK 21）
REM 不影响其他项目的 JDK 17 环境
REM ========================================

REM 设置本项目专用的 JAVA_HOME（仅当前窗口有效）
set JAVA_HOME=C:\graalvm\graalvm-jdk-21.0.8+12.1
set PATH=%JAVA_HOME%\bin;%PATH%

REM 执行 Maven 命令（传递所有参数）
mvn %*
