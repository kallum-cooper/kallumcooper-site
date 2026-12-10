---
title: "Website CI/CD improvements"
description: "From a GitHub merge to a refreshed portfolio: automating Hugo builds, publishing to S3, and invalidating CloudFront — then identifying the next steps for safer releases."
layout: portfolio
eyebrow: "Project case study · Delivery automation"
repo: "https://github.com/kallum-cooper/kallumcooper-site/blob/main/.github/workflows/deploy.yml"
---

## The goal

Updating this portfolio should be a repeatable process: review a source change in GitHub, merge it, and let the pipeline publish the new site. Manually uploading files and clearing caches would make every content update an operational task.

The existing GitHub Actions workflow automates that delivery path. This case study explains what it does today, how it fits alongside Terraform, and the improvements identified by reviewing the three repositories.

## From merge to published website

![A push to main or master starts GitHub Actions, builds Hugo, synchronises generated files to S3, and requests a CloudFront invalidation.](/images/architecture/site-deployment.svg)

### Start with a source change

Content, configuration, CSS, images, and template overrides live in the site repository. The deployment workflow runs on pushes to `main` or `master`, including the push created when a pull request is merged. Feature-branch pushes do not deploy the website.

### Check out the theme and build Hugo

The runner checks out the repository with its theme submodules, then installs Hugo Extended `0.152.2`. The build removes the previous `public/` and `resources/` directories before generating a minified site from `hugo.yaml`.

```sh
hugo --minify --config ./hugo.yaml \
  --cleanDestinationDir --destination ./public
test -f public/index.html
```

The shell stops on command errors. A failed Hugo build or missing homepage stops this job before it reaches the upload step. The current output check verifies the homepage exists; it does not test every page, link, or asset.

### Publish the generated files to S3

The workflow obtains AWS credentials from GitHub repository secrets and configures the London region, `eu-west-2`. It then synchronises the generated output to the private origin bucket:

```sh
aws s3 sync public/ "s3://YOUR_SITE_BUCKET/" --delete
```

The sync uploads new or changed files. `--delete` removes destination objects that are absent from the build, so removed pages and obsolete assets do not remain in the bucket indefinitely.

The generated files are deployed by automation. Changes are made in the Hugo source rather than by editing the live S3 objects.

### Refresh CloudFront's cached content

Uploading a file to S3 does not immediately replace copies already cached by CloudFront. After the sync succeeds, the job requests an invalidation:

```sh
aws cloudfront create-invalidation \
  --distribution-id YOUR_DISTRIBUTION_ID \
  --paths "/*"
```

This asks CloudFront to invalidate all cached paths. On a subsequent request, an edge location can fetch the updated object from the origin. The order matters: publishing first avoids deliberately invalidating the cache before the new files are available.

The current workflow submits the invalidation request; it does not wait for the invalidation to complete. A successful Actions run therefore confirms the request was accepted, rather than proving every edge location has already refreshed.

## CDN caching and browser caching

CloudFront invalidation handles the CDN cache. The site's custom stylesheet also has a content hash in its filename, so a CSS edit gives the browser a new URL to fetch.

These mechanisms work together: the newly served HTML references the matching version of the stylesheet, rather than relying on a browser discarding an older file at the same URL.

## What the infrastructure checks do

Website publishing and infrastructure provisioning have separate responsibilities:

| Repository | Current workflow behaviour |
| --- | --- |
| `kallumcooper-site` | Builds and publishes the website after a push to `main` or `master`. |
| `terraform-modules` | Runs recursive formatting checks, then initialises and validates the S3 and CloudFront modules independently on pull requests and pushes to `main`. |
| `kallumcooper-infra` | Contains a CI file inside `enviroments/prod/site/.github/workflows/`. GitHub discovers workflows at the repository root's `.github/workflows/`. |

The module checks use `terraform init -backend=false` followed by `terraform validate`. They check configuration validity; they do not provision AWS resources or show a production change plan. Their matrix currently omits the visitor-counter module.

## What this demonstrates

The existing pipeline removes the manual steps between an approved content change and publication. Reviewing it also exposes the difference between a successful build, an accepted deployment command, and a verified live website.


[View the deployment workflow](https://github.com/kallum-cooper/kallumcooper-site/blob/main/.github/workflows/deploy.yml) · [Explore the wider site architecture](/how-this-site-works/)
