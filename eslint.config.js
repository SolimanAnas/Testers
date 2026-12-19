export default [
  {
    rules: {
      "no-unused-vars": "error",
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-const-assign": "error",
      "no-fallthrough": "error",
      "no-undef": "error",
    },
    languageOptions: {
      globals: Object.fromEntries(
        "console process setInterval clearInterval Intl URL URLSearchParams document location history window fetch navigator"
          .split(" ")
          .map((k) => [k, "readonly"]),
      ),
    },
  },
];
