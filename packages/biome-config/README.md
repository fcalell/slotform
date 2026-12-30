# @slotform/biome-config

Use the same Biome formatting and lint rules across a Slotform workspace. The CLI configures standalone apps automatically.

To reuse the preset in another package, install `@slotform/biome-config` alongside Biome and extend it in `biome.json`:

```json
{
  "extends": ["@slotform/biome-config/shared.json"]
}
```

[Slotform](https://github.com/fcalell/slotform#readme) · [MIT license](https://github.com/fcalell/slotform/blob/master/LICENSE)
