/**
 * Metro sometimes tries to symbolicate stacks that reference `InternalBytecode.js`
 * (e.g. `InternalBytecode.js:1:1180`) and on Windows it may attempt to read this
 * file from the project root. If it doesn't exist, Metro logs ENOENT repeatedly.
 *
 * This is a harmless placeholder to prevent that noisy symbolication error.
 */

export default {};

