# Changelog

## [5.3.0](https://github.com/marcalexiei/github-actions/compare/v5.2.0...v5.3.0) (2027-01-01)


### Features

* **changeset-tag-approved-releases:** tag v&lt;version&gt; when there is one public package ([#240](https://github.com/marcalexiei/github-actions/issues/240)) ([53cd61f](https://github.com/marcalexiei/github-actions/commit/53cd61f9fb8c617811d9f110fd8b1b76091d5386))

## [5.2.0](https://github.com/marcalexiei/github-actions/compare/v5.1.0...v5.2.0) (2026-12-22)


### Features

* **audit-github-actions:** run arbitre, the new name of jactionlint ([#226](https://github.com/marcalexiei/github-actions/issues/226)) ([e5ddfce](https://github.com/marcalexiei/github-actions/commit/e5ddfce659f49a6aa70f5cc11d7b697daaa22db9))

## [5.1.0](https://github.com/marcalexiei/github-actions/compare/v5.0.0...v5.1.0) (2026-12-17)


### Features

* **changeset-tag-approved-releases:** tag each version approved on npm at the commit it was built from ([#221](https://github.com/marcalexiei/github-actions/issues/221)) ([2b9f343](https://github.com/marcalexiei/github-actions/commit/2b9f343b2760002cd480c8f27967185dab3b88ed))

## [5.0.0](https://github.com/marcalexiei/github-actions/compare/v4.2.2...v5.0.0) (2026-12-07)


### ⚠ BREAKING CHANGES

* **pin-readme-version:** read the tag through the API, and drop the repository input ([#211](https://github.com/marcalexiei/github-actions/issues/211))
* **setup-node-and-pnpm:** key the node_modules cache by the Node.js major, and accept a version, not a range ([#208](https://github.com/marcalexiei/github-actions/issues/208))

### Bug Fixes

* **check-needs:** retry an API call that fails with a server or network error ([#218](https://github.com/marcalexiei/github-actions/issues/218)) ([a2f7e59](https://github.com/marcalexiei/github-actions/commit/a2f7e59395ce7a072e93cd4c10c2959d95aa7ece))
* **check-needs:** wait for the jobs a re-run of failed jobs carries over ([#206](https://github.com/marcalexiei/github-actions/issues/206)) ([a657349](https://github.com/marcalexiei/github-actions/commit/a657349c2ebef777390e72ec0423a093a120b92b))
* **pin-readme-version:** read the tag through the API, and drop the repository input ([#211](https://github.com/marcalexiei/github-actions/issues/211)) ([ff50eac](https://github.com/marcalexiei/github-actions/commit/ff50eac98b5a3ddfc83527d1d15b7c08e70157a0))
* **setup-node-and-pnpm:** key the node_modules cache by the Node.js major, and accept a version, not a range ([#208](https://github.com/marcalexiei/github-actions/issues/208)) ([b79fb73](https://github.com/marcalexiei/github-actions/commit/b79fb73de31d69396bc4f9d232c4ff3a285d3ac5))

## [4.2.2](https://github.com/marcalexiei/github-actions/compare/v4.2.1...v4.2.2) (2026-12-05)


### Bug Fixes

* **setup-node-and-pnpm:** keep pnpm from installing again after a cache hit ([#202](https://github.com/marcalexiei/github-actions/issues/202)) ([c24bc72](https://github.com/marcalexiei/github-actions/commit/c24bc72dccd0a96be11bb4da81a894dc1fa4d7fc))

## [4.2.1](https://github.com/marcalexiei/github-actions/compare/v4.2.0...v4.2.1) (2026-12-05)


### Bug Fixes

* **pin-readme-version:** rewrite the files on macOS runners too ([#195](https://github.com/marcalexiei/github-actions/issues/195)) ([d75fa3e](https://github.com/marcalexiei/github-actions/commit/d75fa3e9a9ce0dc737885e04fe3b834812c99815))
* **setup-node-and-pnpm:** cache installs without scripts under their own key ([#192](https://github.com/marcalexiei/github-actions/issues/192)) ([6de7f5c](https://github.com/marcalexiei/github-actions/commit/6de7f5c9a1fd566d7ed4c20cbc86cfef8fbca088))
* **setup-node-and-pnpm:** hint at a key rotation when npm's key signed nothing ([#193](https://github.com/marcalexiei/github-actions/issues/193)) ([15c058a](https://github.com/marcalexiei/github-actions/commit/15c058a597ca521e5f3f595b7f4b9ace45fbacb5))
* **setup-node-and-pnpm:** run pnpm install when a package.json changes ([#191](https://github.com/marcalexiei/github-actions/issues/191)) ([4283bc4](https://github.com/marcalexiei/github-actions/commit/4283bc493fedb70673cbd1b430c1754152371c5a))
* **setup-node-and-pnpm:** work in a repository without pnpm-workspace.yaml ([#190](https://github.com/marcalexiei/github-actions/issues/190)) ([682296b](https://github.com/marcalexiei/github-actions/commit/682296b2851641da015b7de4aedf35bb067a9c70))

## [4.2.0](https://github.com/marcalexiei/github-actions/compare/v4.1.0...v4.2.0) (2026-12-02)


### Features

* **deps:** update jdx/jactionlint action to v2.7.0 ([#181](https://github.com/marcalexiei/github-actions/issues/181)) ([f01d1a7](https://github.com/marcalexiei/github-actions/commit/f01d1a7b91bcfe86c2d9c7b9bd45831bac7b2ef3))
* **deps:** update zizmorcore/zizmor-action action to v0.9.2 ([#182](https://github.com/marcalexiei/github-actions/issues/182)) ([ef4e95a](https://github.com/marcalexiei/github-actions/commit/ef4e95a3b9748a3a08fdc963668aea0486ee0c9e))
* **setup-node-and-pnpm:** cache and ignore-scripts inputs for jobs that publish ([#183](https://github.com/marcalexiei/github-actions/issues/183)) ([1bc50cb](https://github.com/marcalexiei/github-actions/commit/1bc50cbccb8b3a7533d439a48362393ab2cf0472))

## [4.1.0](https://github.com/marcalexiei/github-actions/compare/v4.0.2...v4.1.0) (2026-11-30)


### Features

* **setup-node-and-pnpm:** set up a registry only when registry-url is passed ([#174](https://github.com/marcalexiei/github-actions/issues/174)) ([d7136e8](https://github.com/marcalexiei/github-actions/commit/d7136e8fb351c692cda26494b4dfcd6b073d9acd))

## [4.0.2](https://github.com/marcalexiei/github-actions/compare/v4.0.1...v4.0.2) (2026-11-25)


### Performance Improvements

* **setup-node-and-pnpm:** download Node.js and pnpm while node_modules restores ([#170](https://github.com/marcalexiei/github-actions/issues/170)) ([c7f438f](https://github.com/marcalexiei/github-actions/commit/c7f438fe35ef52a240bdbee0ba8105b223eb696d))

## [4.0.1](https://github.com/marcalexiei/github-actions/compare/v4.0.0...v4.0.1) (2026-11-24)


### Bug Fixes

* **setup-node-and-pnpm:** download pnpm directly instead of through pnpm/setup ([#167](https://github.com/marcalexiei/github-actions/issues/167)) ([85e4fa7](https://github.com/marcalexiei/github-actions/commit/85e4fa76d7b9d12fae9c52ab7a6791e21b70accc))

## [4.0.0](https://github.com/marcalexiei/github-actions/compare/v3.0.0...v4.0.0) (2026-11-22)


### ⚠ BREAKING CHANGES

* setup-github-app-user-bot is removed. Create the token with actions/create-github-app-token; no bot identity is needed when commits go through the API.

### Features

* remove setup-github-app-user-bot ([#164](https://github.com/marcalexiei/github-actions/issues/164)) ([6fee914](https://github.com/marcalexiei/github-actions/commit/6fee914e3ea2e329fba577159791eac6599248fa))

## [3.0.0](https://github.com/marcalexiei/github-actions/compare/v2.6.5...v3.0.0) (2026-11-22)


### ⚠ BREAKING CHANGES

* **setup-github-app-user-bot:** `app-id` is removed. Pass the same value as `client-id`.

### Features

* **audit-github-actions:** add an action that runs zizmor and jactionlint ([#160](https://github.com/marcalexiei/github-actions/issues/160)) ([e40bcb4](https://github.com/marcalexiei/github-actions/commit/e40bcb435d226920323b074ebfea72f53c66c626))
* **deps:** update actions/create-github-app-token action to v3.4.0 ([#115](https://github.com/marcalexiei/github-actions/issues/115)) ([5be191c](https://github.com/marcalexiei/github-actions/commit/5be191c1aa6f5bf6f4dcd19bb135334c23a2de4a))
* **setup-github-app-user-bot:** rename the app-id input to client-id ([#159](https://github.com/marcalexiei/github-actions/issues/159)) ([b574af9](https://github.com/marcalexiei/github-actions/commit/b574af9e82fc734d2ca2ceda912ae61112ed7b62))

## [2.6.5](https://github.com/marcalexiei/github-actions/compare/v2.6.4...v2.6.5) (2026-11-19)


### Bug Fixes

* **setup-node-and-pnpm:** skip node_modules cached against the old pnpm store ([#154](https://github.com/marcalexiei/github-actions/issues/154)) ([954435c](https://github.com/marcalexiei/github-actions/commit/954435ca0bc08ecfab4b02ba6c2514d77e7306a7))

## [2.6.4](https://github.com/marcalexiei/github-actions/compare/v2.6.3...v2.6.4) (2026-11-19)


### Performance Improvements

* **setup-node-and-pnpm:** install pnpm with pnpm/setup ([#151](https://github.com/marcalexiei/github-actions/issues/151)) ([cb4e8d1](https://github.com/marcalexiei/github-actions/commit/cb4e8d107005b707a9534fc9034c33cb8b24d70f))

## [2.6.3](https://github.com/marcalexiei/github-actions/compare/v2.6.2...v2.6.3) (2026-11-19)


### Performance Improvements

* **setup-node-and-pnpm:** download pnpm directly on Windows too ([#147](https://github.com/marcalexiei/github-actions/issues/147)) ([f56190d](https://github.com/marcalexiei/github-actions/commit/f56190d59cdcf06514575a93b8769235b41f57eb))

## [2.6.2](https://github.com/marcalexiei/github-actions/compare/v2.6.1...v2.6.2) (2026-11-19)


### Performance Improvements

* **setup-node-and-pnpm:** download pnpm directly and cache Node.js with node_modules ([#137](https://github.com/marcalexiei/github-actions/issues/137)) ([1e9813d](https://github.com/marcalexiei/github-actions/commit/1e9813df98c7d34ddd6bff53893e8b3300527cc6))

## [2.6.1](https://github.com/marcalexiei/github-actions/compare/v2.6.0...v2.6.1) (2026-11-19)


### Performance Improvements

* **setup-node-and-pnpm:** cache pnpm and Node.js in one entry ([#133](https://github.com/marcalexiei/github-actions/issues/133)) ([95dad15](https://github.com/marcalexiei/github-actions/commit/95dad156e41290da3c2b42e5161748433f2555ea))

## [2.6.0](https://github.com/marcalexiei/github-actions/compare/v2.5.0...v2.6.0) (2026-11-19)


### Features

* **deps:** update the actions the published actions use ([#126](https://github.com/marcalexiei/github-actions/issues/126)) ([4663161](https://github.com/marcalexiei/github-actions/commit/4663161f3e59c571607265a8e3f8a71c7103188b))


### Bug Fixes

* **pin-readme-version:** accept only strict vX.Y.Z tags ([#124](https://github.com/marcalexiei/github-actions/issues/124)) ([3f34727](https://github.com/marcalexiei/github-actions/commit/3f347270375a3a65bafb52c36533c1aa210e4058))


### Performance Improvements

* **setup-node-and-pnpm:** cache pnpm ([#127](https://github.com/marcalexiei/github-actions/issues/127)) ([14b2b2a](https://github.com/marcalexiei/github-actions/commit/14b2b2aa5f97d93d4d716f6f40bd92e17049b44a))
* **setup-node-and-pnpm:** restore the last node_modules after a lockfile change ([#130](https://github.com/marcalexiei/github-actions/issues/130)) ([d6fbe04](https://github.com/marcalexiei/github-actions/commit/d6fbe04a60fe33b5bc35a177b0eff959edd2579b))

## [2.5.0](https://github.com/marcalexiei/github-actions/compare/v2.4.2...v2.5.0) (2026-10-30)


### Features

* add check-needs, a gate that counts each matrix leg ([#92](https://github.com/marcalexiei/github-actions/issues/92)) ([dd54006](https://github.com/marcalexiei/github-actions/commit/dd54006b56b00c8e7e37efbf58870c32280df21f))
* add pin-readme-version, which pins README examples to a release's commit ([#96](https://github.com/marcalexiei/github-actions/issues/96)) ([0fbf6e1](https://github.com/marcalexiei/github-actions/commit/0fbf6e1b7ab86f697ee931d24ec45e4ed88459a7))

## [2.4.2](https://github.com/marcalexiei/github-actions/compare/v2.4.1...v2.4.2) (2026-10-10)


### Bug Fixes

* **setup-node-and-pnpm:** skip the Node.js binary cache when the runner already ships the version ([#86](https://github.com/marcalexiei/github-actions/issues/86)) ([c33f70a](https://github.com/marcalexiei/github-actions/commit/c33f70adf6d72ee1dc3a7ba59d82c28f06fb12c3))

## [2.4.1](https://github.com/marcalexiei/github-actions/compare/v2.4.0...v2.4.1) (2026-10-10)


### Bug Fixes

* **setup-node-and-pnpm:** drop the pnpm store cache and save caches only on the default branch ([#83](https://github.com/marcalexiei/github-actions/issues/83)) ([3f31459](https://github.com/marcalexiei/github-actions/commit/3f31459ed0d0268207fc515b42ce63d17d68a914))

## [2.4.0](https://github.com/marcalexiei/github-actions/compare/v2.3.1...v2.4.0) (2026-10-06)


### Features

* **setup-node-and-pnpm:** cache node_modules, the pnpm store and the Node.js binary ([#78](https://github.com/marcalexiei/github-actions/issues/78)) ([020020c](https://github.com/marcalexiei/github-actions/commit/020020c336cb9ab3d5315fc1b51cb8e996199484))

## [2.3.1](https://github.com/marcalexiei/github-actions/compare/v2.3.0...v2.3.1) (2026-09-13)


### Bug Fixes

* **setup-github-app-user-bot:** mark app-id and private-key as required ([#67](https://github.com/marcalexiei/github-actions/issues/67)) ([02a8648](https://github.com/marcalexiei/github-actions/commit/02a8648526b78aabc51212f1deea978986416d0f))

## [2.3.0](https://github.com/marcalexiei/github-actions/compare/v2.2.0...v2.3.0) (2026-09-10)


### Features

* **deps:** update pnpm/action-setup action to v6.1.0 ([#58](https://github.com/marcalexiei/github-actions/issues/58)) ([3d62d04](https://github.com/marcalexiei/github-actions/commit/3d62d04dee986e87429cc7c570f6bd1e4fde8b68))

## [2.2.0](https://github.com/marcalexiei/github-actions/compare/v2.1.0...v2.2.0) (2026-08-01)


### Features

* **deps:** update actions/setup-node action to v7 ([#55](https://github.com/marcalexiei/github-actions/issues/55)) ([042a145](https://github.com/marcalexiei/github-actions/commit/042a1457173fad3c4a165a387ea4fbcb61f682bf))

## [2.1.0](https://github.com/marcalexiei/github-actions/compare/v2.0.0...v2.1.0) (2026-07-11)


### Features

* **deps:** update pnpm/action-setup action to v6.0.9 ([#44](https://github.com/marcalexiei/github-actions/issues/44)) ([5649fa0](https://github.com/marcalexiei/github-actions/commit/5649fa09e8ff7e8cda019e6241545c1a39731c1c))

## [2.0.0](https://github.com/marcalexiei/github-actions/compare/v1.4.0...v2.0.0) (2026-06-02)


### ⚠ BREAKING CHANGES

* action paths no longer include `.github/actions/`. Update `uses:` references to `marcalexiei/github-actions/<action-name>@<ref>`.

### Features

* **deps:** update actions/create-github-app-token action to v3.2.0 ([#38](https://github.com/marcalexiei/github-actions/issues/38)) ([19e8ae1](https://github.com/marcalexiei/github-actions/commit/19e8ae1d9c7319e7fb87e30949a6a1375bf1cc0d))
* move actions to repo root to shorten usage path ([#41](https://github.com/marcalexiei/github-actions/issues/41)) ([531846a](https://github.com/marcalexiei/github-actions/commit/531846a5636dd96f628befc80ba27cd247ed2254))

## [1.4.0](https://github.com/marcalexiei/github-actions/compare/v1.3.1...v1.4.0) (2026-06-01)


### Features

* **deps:** update pnpm/action-setup action to v6.0.8 ([#32](https://github.com/marcalexiei/github-actions/issues/32)) ([96cf2ca](https://github.com/marcalexiei/github-actions/commit/96cf2ca04ad05130ddda2da92e84cd48b73db8b4))

## [1.3.1](https://github.com/marcalexiei/github-actions/compare/v1.3.0...v1.3.1) (2026-05-22)


### Bug Fixes

* **setup-node-and-pnpm:** use `standalone` on `setup-pnpm` to avoid error during self-installer due to a mismatch in node-version ([8a3cc4e](https://github.com/marcalexiei/github-actions/commit/8a3cc4e94038d1a08d27b37cfd2299fefb23adf8))

## [1.3.0](https://github.com/marcalexiei/github-actions/compare/v1.2.0...v1.3.0) (2026-05-15)


### Features

* add zizmor checks and apply fixes ([#25](https://github.com/marcalexiei/github-actions/issues/25)) ([c7e3087](https://github.com/marcalexiei/github-actions/commit/c7e308705c24aea343da5f8fa577041476afc5da))


### Bug Fixes

* resolve all zizmor reports ([#28](https://github.com/marcalexiei/github-actions/issues/28)) ([fa132a7](https://github.com/marcalexiei/github-actions/commit/fa132a7eac36a2219bc3416b0f4c88147572ee34))

## [1.2.0](https://github.com/marcalexiei/github-actions/compare/v1.1.0...v1.2.0) (2026-05-04)


### Features

* **deps:** update pnpm/action-setup action to v6.0.4 ([#20](https://github.com/marcalexiei/github-actions/issues/20)) ([23d5b6a](https://github.com/marcalexiei/github-actions/commit/23d5b6a60ac5e9651c671bf47c771d2e1ce63a83))
* **deps:** update pnpm/action-setup action to v6.0.5 ([#24](https://github.com/marcalexiei/github-actions/issues/24)) ([d572454](https://github.com/marcalexiei/github-actions/commit/d572454b72c2c230ea03f3ef29f644160ae42f8f))

## [1.1.0](https://github.com/marcalexiei/github-actions/compare/v1.0.0...v1.1.0) (2026-04-29)


### Features

* **deps:** update pnpm/action-setup action to v6 ([#16](https://github.com/marcalexiei/github-actions/issues/16)) ([401ee86](https://github.com/marcalexiei/github-actions/commit/401ee866eb5091bf394b52b7aab5405632f7987f))

## 1.0.0 (2026-04-29)


### Features

* add `setup-github-app-user-bot` ([0a58209](https://github.com/marcalexiei/github-actions/commit/0a582093740e8f2bfb224230c26103b62d7ce558))
* add setup-node-and-pnpm ([eabec61](https://github.com/marcalexiei/github-actions/commit/eabec612582b0cca8cb732c6d590508f8eb78c70))
* initial commit ([ade9b4e](https://github.com/marcalexiei/github-actions/commit/ade9b4eae7ac387219c65b310f2c3f41742fd86d))
* **setup-github-app-user-bot:** update input ([975a949](https://github.com/marcalexiei/github-actions/commit/975a94987ffbad58efaff8279e942c8d8e018ac3))
* use hash for actions ([#13](https://github.com/marcalexiei/github-actions/issues/13)) ([834cd57](https://github.com/marcalexiei/github-actions/commit/834cd57e13b921dec4ba93cd598f02e9e25794ff))
